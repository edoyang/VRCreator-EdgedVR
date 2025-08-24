using UnityEngine;
using UnityEngine.UI;
using TMPro;
using System.Collections;
using UnityEngine.Networking;
using System.Collections.Generic;
using System.IO;
using UnityEngine.InputSystem;

[System.Serializable]
public class UpdateModelData
{
    public Vector3 position;
    public Vector3 rotation;
    public Vector3 scale;
    public string model_name;
    public string cloudinary_url;
    public string[] description;
    public string _id;
}

[System.Serializable]
public class UpdateEnvironmentData
{
    public string _id;
    public List<UpdateModelData> models;
    public List<AdditionModel> addition_models;
}

[System.Serializable]
public class AdditionModel
{
    public Vector3 position;
    public Vector3 rotation;
    public Vector3 scale;
    public string model_name;
    public string[] description;
}

public class EnvironmentUpdater : MonoBehaviour
{
    [Header("UI")]
    public Canvas updateCanvas;
    public Button updateButton;
    public TMP_Text statusText;
    
    [Header("References")]
    public Transform modelsContainer;
    
    [Header("API Settings")]
    public string apiUrl = "http://localhost:3000/environments";
    
    private string currentEnvironmentId;
    private Dictionary<string, string> newModelPaths;
    public Dictionary<string, APIModelData> originalAPIModels;
    private Dictionary<string, string[]> newModelDescriptions;
    private Dictionary<string, string[]> updatedModelDescriptions;

    void Start()
    {
        updateCanvas.gameObject.SetActive(false);
        updateButton.onClick.AddListener(UpdateEnvironment);

        currentEnvironmentId = PlayerPrefs.GetString("CurrentEnvironmentId", "");
        newModelPaths = new Dictionary<string, string>();
        originalAPIModels = new Dictionary<string, APIModelData>();
        newModelDescriptions = new Dictionary<string, string[]>();
        updatedModelDescriptions = new Dictionary<string, string[]>();

        StoreOriginalAPIData();
    }
    
    void StoreOriginalAPIData()
    {
        string environmentData = PlayerPrefs.GetString("OriginalEnvironmentData", "");
        if (!string.IsNullOrEmpty(environmentData))
        {
            try
            {
                APIEnvironmentDetails envDetails = JsonUtility.FromJson<APIEnvironmentDetails>(environmentData);
                foreach (var model in envDetails.models)
                {
                    originalAPIModels[model.model_name] = model;
                }
            }
            catch (System.Exception e)
            {
                Debug.LogError("Error parsing original environment data: " + e.Message);
            }
        }
    }
    
    void Update()
    {
        if (Keyboard.current.uKey.wasPressedThisFrame)
        {
            updateCanvas.gameObject.SetActive(!updateCanvas.gameObject.activeSelf);
        }
    }
    
    public void RegisterNewModel(string modelName, string filePath, string[] descriptions)
    {
        newModelPaths[modelName] = filePath;
        newModelDescriptions[modelName] = descriptions;
    }
    
    public void UpdateModelDescription(string modelName, string[] descriptions)
    {
        updatedModelDescriptions[modelName] = descriptions;
    }
    
    void UpdateEnvironment()
    {
        if (string.IsNullOrEmpty(currentEnvironmentId))
        {
            if (statusText != null)
                statusText.text = "No environment ID found";
            return;
        }
        
        StartCoroutine(CollectAndSendData());
    }
    
    IEnumerator CollectAndSendData()
    {
        if (statusText != null)
            statusText.text = "Collecting data...";
        
        UpdateEnvironmentData updateData = new UpdateEnvironmentData();
        updateData._id = currentEnvironmentId;
        updateData.models = new List<UpdateModelData>();
        updateData.addition_models = new List<AdditionModel>();
        
        foreach (Transform child in modelsContainer)
        {
            APIModelValues apiValues = child.GetComponent<APIModelValues>();
            
            if (apiValues != null)
            {
                UpdateModelData modelData = new UpdateModelData();
                modelData.position = child.transform.position;
                modelData.rotation = child.transform.eulerAngles;
                modelData.scale = child.transform.localScale;
                modelData.model_name = child.name;
                
                if (originalAPIModels.ContainsKey(child.name))
                {
                    var originalModel = originalAPIModels[child.name];
                    modelData.cloudinary_url = originalModel.cloudinary_url;
                    modelData._id = originalModel._id;
                    
                    if (updatedModelDescriptions.ContainsKey(child.name))
                    {
                        modelData.description = updatedModelDescriptions[child.name];
                    }
                    else
                    {
                        modelData.description = originalModel.description;
                    }
                }
                else
                {
                    modelData.cloudinary_url = "";
                    modelData.description = new string[] { };
                    modelData._id = "";
                }
                
                updateData.models.Add(modelData);
            }
            else
            {
                AdditionModel additionModel = new AdditionModel();
                additionModel.position = child.transform.position;
                additionModel.rotation = child.transform.eulerAngles;
                additionModel.scale = child.transform.localScale;
                additionModel.model_name = child.name;
                
                if (newModelDescriptions.ContainsKey(child.name))
                {
                    additionModel.description = newModelDescriptions[child.name];
                }
                else
                {
                    additionModel.description = new string[] { };
                }
                
                updateData.addition_models.Add(additionModel);
            }
        }
        
        yield return StartCoroutine(SendUpdateRequest(updateData));
    }
    
    IEnumerator SendUpdateRequest(UpdateEnvironmentData updateData)
    {
        if (statusText != null)
            statusText.text = "Sending update...";
        
        List<IMultipartFormSection> formData = new List<IMultipartFormSection>();
        
        string jsonData = JsonUtility.ToJson(updateData);
        formData.Add(new MultipartFormDataSection("data", jsonData));
        
        foreach (var additionModel in updateData.addition_models)
        {
            if (newModelPaths.ContainsKey(additionModel.model_name))
            {
                string filePath = newModelPaths[additionModel.model_name];
                if (File.Exists(filePath))
                {
                    byte[] fileData = File.ReadAllBytes(filePath);
                    string fileName = Path.GetFileName(filePath);
                    formData.Add(new MultipartFormFileSection("model_files", fileData, fileName, "application/octet-stream"));
                }
            }
        }
        
        string url = apiUrl + "/" + currentEnvironmentId;
        
        using (UnityWebRequest request = UnityWebRequest.Post(url, formData))
        {
            request.method = "PUT";
            yield return request.SendWebRequest();
            
            if (request.result == UnityWebRequest.Result.Success)
            {
                if (statusText != null)
                    statusText.text = "Environment updated successfully!";
                
                UpdateLocalAPIData(updateData);
                
                newModelPaths.Clear();
                newModelDescriptions.Clear();
                updatedModelDescriptions.Clear();
            }
            else
            {
                if (statusText != null)
                    statusText.text = "Update failed: " + request.error;
            }
        }
    }
    
    void UpdateLocalAPIData(UpdateEnvironmentData updateData)
    {
        foreach (var updatedModel in updateData.models)
        {
            if (originalAPIModels.ContainsKey(updatedModel.model_name))
            {
                var existingModel = originalAPIModels[updatedModel.model_name];
                existingModel.position = updatedModel.position;
                existingModel.rotation = updatedModel.rotation;
                existingModel.scale = updatedModel.scale;
                existingModel.description = updatedModel.description;
                originalAPIModels[updatedModel.model_name] = existingModel;
            }
        }
        
        foreach (var additionModel in updateData.addition_models)
        {
            APIModelData newAPIModel = new APIModelData();
            newAPIModel.position = additionModel.position;
            newAPIModel.rotation = additionModel.rotation;
            newAPIModel.scale = additionModel.scale;
            newAPIModel.model_name = additionModel.model_name;
            newAPIModel.description = additionModel.description;
            newAPIModel.cloudinary_url = "";
            newAPIModel.meshCollider = false;
            newAPIModel.gravity = false;
            newAPIModel._id = "";
            
            originalAPIModels[additionModel.model_name] = newAPIModel;
            
            GameObject modelObj = GameObject.Find(additionModel.model_name);
            if (modelObj != null && modelObj.transform.parent == modelsContainer)
            {
                APIModelValues apiValues = modelObj.GetComponent<APIModelValues>();
                if (apiValues == null)
                {
                    apiValues = modelObj.AddComponent<APIModelValues>();
                }
                apiValues.originalPosition = additionModel.position;
                apiValues.originalRotation = additionModel.rotation;
                apiValues.originalScale = additionModel.scale;
            }
        }
    }
}