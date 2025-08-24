using UnityEngine;
using GLTFast;
using System.Collections;
using System.Collections.Generic;

[System.Serializable]
public class APIModelData
{
    public Vector3 position;
    public Vector3 rotation;
    public Vector3 scale;
    public string model_name;
    public string cloudinary_url;
    public string[] description;
    public bool meshCollider;
    public bool gravity;
    public string _id;
}

[System.Serializable]
public class APIEnvironmentDetails
{
    public string _id;
    public List<APIModelData> models;
    public string created_at;
    public int __v;
}

public class ModelAPILoader : MonoBehaviour
{
    [Header("Model Container")]
    public Transform modelContainer;
    
    private bool hasCheckedData = false;
    
    void Start()
    {
        CheckForEnvironmentData();
    }
    
    void Update()
    {
        if (!hasCheckedData)
        {
            CheckForEnvironmentData();
        }
    }
    
    void CheckForEnvironmentData()
    {
        string environmentData = PlayerPrefs.GetString("EnvironmentData", "");
        
        if (!string.IsNullOrEmpty(environmentData))
        {
            hasCheckedData = true;
            LoadModels(environmentData);
            PlayerPrefs.DeleteKey("EnvironmentData");
        }
    }
    
    void LoadModels(string jsonData)
    {
        APIEnvironmentDetails envDetails = JsonUtility.FromJson<APIEnvironmentDetails>(jsonData);
        
        foreach (APIModelData modelData in envDetails.models)
        {
            StartCoroutine(LoadGLTFModel(modelData));
        }
    }
    
    IEnumerator LoadGLTFModel(APIModelData modelData)
    {
        var gltf = new GltfImport();
        
        var task = gltf.Load(modelData.cloudinary_url);
        yield return new WaitUntil(() => task.IsCompleted);
        
        bool success = task.Result;
        
        if (success)
        {
            GameObject modelInstance = new GameObject(modelData.model_name);
            modelInstance.transform.SetParent(modelContainer);
            
            APIModelValues apiValues = modelInstance.AddComponent<APIModelValues>();
            apiValues.originalPosition = modelData.position;
            apiValues.originalRotation = modelData.rotation;
            apiValues.originalScale = modelData.scale;
            
            var instantiateTask = gltf.InstantiateMainSceneAsync(modelInstance.transform);
            yield return new WaitUntil(() => instantiateTask.IsCompleted);
            
            bool instantiated = instantiateTask.Result;
            
            if (instantiated)
            {
                SetChildrenToZero(modelInstance);
                
                modelInstance.transform.position = modelData.position;
                modelInstance.transform.rotation = Quaternion.Euler(modelData.rotation);
                modelInstance.transform.localScale = modelData.scale;
                
                AddColliderToModel(modelInstance);
            }
        }
    }
    
    void SetChildrenToZero(GameObject modelInstance)
    {
        foreach (Transform child in modelInstance.transform)
        {
            child.localPosition = Vector3.zero;
            child.localScale = Vector3.one;
        }
    }
    
    void AddColliderToModel(GameObject modelInstance)
    {
        MeshFilter[] meshFilters = modelInstance.GetComponentsInChildren<MeshFilter>();
        
        if (meshFilters.Length > 0)
        {
            if (meshFilters.Length == 1 && IsValidForConvexMesh(meshFilters[0].sharedMesh))
            {
                MeshCollider meshCollider = modelInstance.AddComponent<MeshCollider>();
                meshCollider.sharedMesh = meshFilters[0].sharedMesh;
                meshCollider.convex = true;
            }
            else
            {
                bool anyValidMesh = false;
                foreach (MeshFilter meshFilter in meshFilters)
                {
                    if (meshFilter.sharedMesh != null && IsValidForConvexMesh(meshFilter.sharedMesh))
                    {
                        MeshCollider meshCollider = meshFilter.gameObject.AddComponent<MeshCollider>();
                        meshCollider.sharedMesh = meshFilter.sharedMesh;
                        meshCollider.convex = true;
                        anyValidMesh = true;
                    }
                }
                
                if (!anyValidMesh)
                {
                    AddBoundsBasedCollider(modelInstance);
                }
            }
        }
        else
        {
            AddBoundsBasedCollider(modelInstance);
        }
    }
    
    bool IsValidForConvexMesh(Mesh mesh)
    {
        return mesh != null && mesh.triangles.Length <= 768;
    }
    
    void AddBoundsBasedCollider(GameObject modelInstance)
    {
        Renderer[] renderers = modelInstance.GetComponentsInChildren<Renderer>();
        if (renderers.Length > 0)
        {
            Vector3 min = Vector3.positiveInfinity;
            Vector3 max = Vector3.negativeInfinity;
            
            foreach (Renderer renderer in renderers)
            {
                Bounds localBounds = renderer.bounds;
                Vector3 localMin = modelInstance.transform.InverseTransformPoint(localBounds.min);
                Vector3 localMax = modelInstance.transform.InverseTransformPoint(localBounds.max);
                
                min = Vector3.Min(min, localMin);
                max = Vector3.Max(max, localMax);
            }
            
            BoxCollider boxCollider = modelInstance.AddComponent<BoxCollider>();
            boxCollider.center = (min + max) * 0.5f;
            boxCollider.size = max - min;
        }
        else
        {
            modelInstance.AddComponent<BoxCollider>();
        }
    }
}