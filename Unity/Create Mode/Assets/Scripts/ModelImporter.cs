using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UI;
using UnityEngine.EventSystems;
using TMPro;
using SFB;
using GLTFast;
using System.Collections.Generic;

public class ModelImporter : MonoBehaviour
{
    public Canvas canvas;
    public TMP_InputField modelNameInput;
    public TMP_InputField descriptionInput;
    public Button nextDescriptionButton;
    public Button previousDescriptionButton;
    public TMP_InputField positionX;
    public TMP_InputField positionY;
    public TMP_InputField positionZ;
    public TMP_InputField rotationX;
    public TMP_InputField rotationY;
    public TMP_InputField rotationZ;
    public TMP_InputField scaleX;
    public TMP_InputField scaleY;
    public TMP_InputField scaleZ;
    public Button confirmButton;
    public Button resetButton;
    public Button deleteButton;
    public Button closeButton;
    public GameObject modelsContainer;
    
    private GameObject currentModel;
    private Camera playerCamera;
    private bool isDragging = false;
    private TMP_InputField draggedField;
    private Vector2 lastMousePosition;
    private float dragSensitivity = 0.1f;
    private bool isNewImport = false;
    private bool isAPIModel = false;
    private Vector3 originalAPIPosition;
    private Vector3 originalAPIRotation;
    private Vector3 originalAPIScale;
    private EnvironmentUpdater environmentUpdater;
    private string lastImportedFilePath;
    private List<string> currentDescriptions;
    private int currentDescriptionIndex;
    
    void Start()
    {
        canvas.gameObject.SetActive(false);
        playerCamera = Camera.main;
        
        environmentUpdater = FindFirstObjectByType<EnvironmentUpdater>();
        currentDescriptions = new List<string>();
        
        SetupInputField(positionX);
        SetupInputField(positionY);
        SetupInputField(positionZ);
        SetupInputField(rotationX);
        SetupInputField(rotationY);
        SetupInputField(rotationZ);
        SetupInputField(scaleX);
        SetupInputField(scaleY);
        SetupInputField(scaleZ);
        
        confirmButton.onClick.AddListener(ConfirmModel);
        resetButton.onClick.AddListener(ResetValues);
        deleteButton.onClick.AddListener(DeleteModel);
        closeButton.onClick.AddListener(ClosePanel);
        nextDescriptionButton.onClick.AddListener(NextDescription);
        previousDescriptionButton.onClick.AddListener(PreviousDescription);
        
        descriptionInput.onValueChanged.AddListener(OnDescriptionChanged);
    }
    
    void SetupInputField(TMP_InputField inputField)
    {
        inputField.contentType = TMP_InputField.ContentType.DecimalNumber;
        inputField.onValueChanged.AddListener(delegate { UpdateModelTransform(); });
        
        EventTrigger trigger = inputField.gameObject.GetComponent<EventTrigger>();
        if (trigger == null)
        {
            trigger = inputField.gameObject.AddComponent<EventTrigger>();
        }
        
        EventTrigger.Entry pointerDown = new EventTrigger.Entry();
        pointerDown.eventID = EventTriggerType.PointerDown;
        pointerDown.callback.AddListener((data) => { OnPointerDown((PointerEventData)data, inputField); });
        trigger.triggers.Add(pointerDown);
        
        EventTrigger.Entry drag = new EventTrigger.Entry();
        drag.eventID = EventTriggerType.Drag;
        drag.callback.AddListener((data) => { OnDrag((PointerEventData)data); });
        trigger.triggers.Add(drag);
        
        EventTrigger.Entry pointerUp = new EventTrigger.Entry();
        pointerUp.eventID = EventTriggerType.PointerUp;
        pointerUp.callback.AddListener((data) => { OnPointerUp((PointerEventData)data); });
        trigger.triggers.Add(pointerUp);
    }
    
    void OnPointerDown(PointerEventData eventData, TMP_InputField inputField)
    {
        isDragging = true;
        draggedField = inputField;
        lastMousePosition = eventData.position;
    }
    
    void OnDrag(PointerEventData eventData)
    {
        if (!isDragging || draggedField == null) return;
        
        Vector2 mouseDelta = eventData.position - lastMousePosition;
        float deltaValue = mouseDelta.x * dragSensitivity;
        
        float currentValue = float.TryParse(draggedField.text, out currentValue) ? currentValue : 0f;
        float newValue = currentValue + deltaValue;
        
        draggedField.text = newValue.ToString("F2");
        
        lastMousePosition = eventData.position;
    }
    
    void OnPointerUp(PointerEventData eventData)
    {
        isDragging = false;
        draggedField = null;
    }
    
    void Update()
    {
        if (Keyboard.current.iKey.wasPressedThisFrame && !canvas.gameObject.activeSelf)
        {
            canvas.gameObject.SetActive(true);
            BrowseFile();
        }
        
        if (Mouse.current.leftButton.wasPressedThisFrame && !canvas.gameObject.activeSelf)
        {
            CheckModelClick();
        }
    }
    
    void CheckModelClick()
    {
        Ray ray = playerCamera.ScreenPointToRay(Mouse.current.position.ReadValue());
        RaycastHit hit;
        
        if (Physics.Raycast(ray, out hit))
        {
            GameObject clickedObject = hit.collider.gameObject;
            
            Transform parent = clickedObject.transform;
            while (parent != null)
            {
                if (parent.parent == modelsContainer.transform)
                {
                    currentModel = parent.gameObject;
                    isNewImport = false;
                    isAPIModel = currentModel.GetComponent<APIModelValues>() != null;
                    
                    if (isAPIModel)
                    {
                        StoreOriginalAPIValues();
                    }
                    
                    OpenEditMode();
                    return;
                }
                parent = parent.parent;
            }
            
            if (clickedObject.transform.parent == modelsContainer.transform)
            {
                currentModel = clickedObject;
                isNewImport = false;
                isAPIModel = currentModel.GetComponent<APIModelValues>() != null;
                
                if (isAPIModel)
                {
                    StoreOriginalAPIValues();
                }
                
                OpenEditMode();
            }
        }
    }
    
    void StoreOriginalAPIValues()
    {
        APIModelValues apiValues = currentModel.GetComponent<APIModelValues>();
        if (apiValues != null)
        {
            originalAPIPosition = apiValues.originalPosition;
            originalAPIRotation = apiValues.originalRotation;
            originalAPIScale = apiValues.originalScale;
        }
    }
    
    void OpenEditMode()
    {
        canvas.gameObject.SetActive(true);
        LoadModelData();
    }
    
    void LoadModelData()
    {
        if (currentModel == null) return;
        
        modelNameInput.text = currentModel.name;
        
        if (isAPIModel)
        {
            LoadAPIModelValues();
            LoadAPIDescriptions();
        }
        else
        {
            LoadCurrentModelValues();
            LoadNewModelDescriptions();
        }
        
        UpdateDescriptionUI();
    }
    
    void LoadAPIModelValues()
    {
        positionX.text = originalAPIPosition.x.ToString("F2");
        positionY.text = originalAPIPosition.y.ToString("F2");
        positionZ.text = originalAPIPosition.z.ToString("F2");
        rotationX.text = originalAPIRotation.x.ToString("F2");
        rotationY.text = originalAPIRotation.y.ToString("F2");
        rotationZ.text = originalAPIRotation.z.ToString("F2");
        scaleX.text = originalAPIScale.x.ToString("F2");
        scaleY.text = originalAPIScale.y.ToString("F2");
        scaleZ.text = originalAPIScale.z.ToString("F2");
    }
    
    void LoadCurrentModelValues()
    {
        positionX.text = currentModel.transform.position.x.ToString("F2");
        positionY.text = currentModel.transform.position.y.ToString("F2");
        positionZ.text = currentModel.transform.position.z.ToString("F2");
        rotationX.text = currentModel.transform.eulerAngles.x.ToString("F2");
        rotationY.text = currentModel.transform.eulerAngles.y.ToString("F2");
        rotationZ.text = currentModel.transform.eulerAngles.z.ToString("F2");
        scaleX.text = currentModel.transform.localScale.x.ToString("F2");
        scaleY.text = currentModel.transform.localScale.y.ToString("F2");
        scaleZ.text = currentModel.transform.localScale.z.ToString("F2");
    }
    
    void LoadAPIDescriptions()
    {
        currentDescriptions.Clear();
        
        if (environmentUpdater != null && environmentUpdater.originalAPIModels.ContainsKey(currentModel.name))
        {
            var originalModel = environmentUpdater.originalAPIModels[currentModel.name];
            if (originalModel.description != null && originalModel.description.Length > 0)
            {
                currentDescriptions.AddRange(originalModel.description);
            }
        }
        
        if (currentDescriptions.Count == 0)
        {
            currentDescriptions.Add("");
        }
        
        currentDescriptionIndex = 0;
    }
    
    void LoadNewModelDescriptions()
    {
        currentDescriptions.Clear();
        currentDescriptions.Add("");
        currentDescriptionIndex = 0;
    }
    
    void UpdateDescriptionUI()
    {
        if (currentDescriptions.Count > 0)
        {
            descriptionInput.text = currentDescriptions[currentDescriptionIndex];
        }
        
        nextDescriptionButton.interactable = currentDescriptionIndex < currentDescriptions.Count - 1 || currentDescriptions.Count == 1;
        previousDescriptionButton.interactable = currentDescriptionIndex > 0;
    }
    
    void NextDescription()
    {
        if (currentDescriptionIndex < currentDescriptions.Count - 1)
        {
            currentDescriptionIndex++;
            UpdateDescriptionUI();
        }
        else
        {
            currentDescriptions.Add("");
            currentDescriptionIndex = currentDescriptions.Count - 1;
            UpdateDescriptionUI();
        }
    }
    
    void PreviousDescription()
    {
        if (currentDescriptionIndex > 0)
        {
            currentDescriptionIndex--;
            UpdateDescriptionUI();
        }
    }
    
    void OnDescriptionChanged(string value)
    {
        if (currentDescriptions.Count > 0)
        {
            currentDescriptions[currentDescriptionIndex] = value;
        }
    }
    
    async void BrowseFile()
    {
        string[] paths = StandaloneFileBrowser.OpenFilePanel("Select 3D Model", "", new[] { new ExtensionFilter("3D Models", "glb", "gltf") }, false);
        
        if (paths.Length > 0 && !string.IsNullOrEmpty(paths[0]))
        {
            string fileName = System.IO.Path.GetFileNameWithoutExtension(paths[0]);
            lastImportedFilePath = paths[0];
            
            currentModel = new GameObject(fileName);
            currentModel.transform.SetParent(modelsContainer.transform);
            isNewImport = true;
            isAPIModel = false;
            
            var gltf = new GltfImport();
            bool success = await gltf.LoadFile(paths[0]);
            
            if (success)
            {
                success = await gltf.InstantiateMainSceneAsync(currentModel.transform);
                
                if (success)
                {
                    SetChildrenToZero();
                    ResetValues();
                }
                else
                {
                    DestroyImmediate(currentModel);
                    currentModel = null;
                    ClosePanel();
                }
            }
            else
            {
                DestroyImmediate(currentModel);
                currentModel = null;
                ClosePanel();
            }
        }
        else
        {
            ClosePanel();
        }
    }
    
    void SetChildrenToZero()
    {
        foreach (Transform child in currentModel.transform)
        {
            child.localPosition = Vector3.zero;
            child.localScale = Vector3.one;
        }
    }
    
    void UpdateModelTransform()
    {
        if (currentModel == null) return;
        
        float px = float.TryParse(positionX.text, out px) ? px : 0f;
        float py = float.TryParse(positionY.text, out py) ? py : 0f;
        float pz = float.TryParse(positionZ.text, out pz) ? pz : 0f;
        
        float rx = float.TryParse(rotationX.text, out rx) ? rx : 0f;
        float ry = float.TryParse(rotationY.text, out ry) ? ry : 0f;
        float rz = float.TryParse(rotationZ.text, out rz) ? rz : 0f;
        
        float sx = float.TryParse(scaleX.text, out sx) ? sx : 1f;
        float sy = float.TryParse(scaleY.text, out sy) ? sy : 1f;
        float sz = float.TryParse(scaleZ.text, out sz) ? sz : 1f;
        
        currentModel.transform.position = new Vector3(px, py, pz);
        currentModel.transform.eulerAngles = new Vector3(rx, ry, rz);
        currentModel.transform.localScale = new Vector3(sx, sy, sz);
        
        if (!string.IsNullOrEmpty(modelNameInput.text) && currentModel.name != modelNameInput.text)
        {
            currentModel.name = modelNameInput.text;
        }
    }
    
    void ConfirmModel()
{
    if (currentModel == null) return;
    
    currentModel.name = modelNameInput.text;
    
    Collider[] existingColliders = currentModel.GetComponents<Collider>();
    foreach (Collider collider in existingColliders)
    {
        DestroyImmediate(collider);
    }
    
    AddColliderToModel(currentModel);
    
    List<string> finalDescriptions = new List<string>();
    foreach (string desc in currentDescriptions)
    {
        if (!string.IsNullOrEmpty(desc.Trim()))
        {
            finalDescriptions.Add(desc.Trim());
        }
    }
    
    if (environmentUpdater != null)
    {
        if (isNewImport && !string.IsNullOrEmpty(lastImportedFilePath))
        {
            environmentUpdater.RegisterNewModel(currentModel.name, lastImportedFilePath, finalDescriptions.ToArray());
        }
        else if (isAPIModel)
        {
            environmentUpdater.UpdateModelDescription(currentModel.name, finalDescriptions.ToArray());
        }
    }
    
    currentModel = null;
    isNewImport = false;
    isAPIModel = false;
    ClosePanel();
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
    
    void ResetValues()
    {
        if (isAPIModel)
        {
            positionX.text = originalAPIPosition.x.ToString("F2");
            positionY.text = originalAPIPosition.y.ToString("F2");
            positionZ.text = originalAPIPosition.z.ToString("F2");
            rotationX.text = originalAPIRotation.x.ToString("F2");
            rotationY.text = originalAPIRotation.y.ToString("F2");
            rotationZ.text = originalAPIRotation.z.ToString("F2");
            scaleX.text = originalAPIScale.x.ToString("F2");
            scaleY.text = originalAPIScale.y.ToString("F2");
            scaleZ.text = originalAPIScale.z.ToString("F2");
        }
        else
        {
            positionX.text = "0";
            positionY.text = "0";
            positionZ.text = "0";
            rotationX.text = "0";
            rotationY.text = "0";
            rotationZ.text = "0";
            scaleX.text = "1";
            scaleY.text = "1";
            scaleZ.text = "1";
        }
        
        LoadModelData();
    }
    
    void DeleteModel()
    {
        if (currentModel != null)
        {
            DestroyImmediate(currentModel);
            currentModel = null;
        }
        
        ClosePanel();
    }
    
    void ClosePanel()
    {
        if (currentModel != null && isNewImport)
        {
            DestroyImmediate(currentModel);
        }
        
        currentModel = null;
        isNewImport = false;
        isAPIModel = false;
        currentDescriptions.Clear();
        currentDescriptionIndex = 0;
        canvas.gameObject.SetActive(false);
    }
}