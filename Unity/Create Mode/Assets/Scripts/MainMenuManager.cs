using UnityEngine;
using UnityEngine.UI;
using TMPro;
using System.Collections;
using UnityEngine.Networking;
using System.Collections.Generic;
using UnityEngine.SceneManagement;

[System.Serializable]
public class EnvironmentData
{
    public string _id;
    public string preview;
}

public class MainMenuManager : MonoBehaviour
{
    [Header("UI References")]
    public Button startButton;
    public GameObject environmentList;
    public Button backButton;
    public TMP_Text loadingText;
    
    [Header("Panels")]
    public GameObject mainMenuPanel;
    public GameObject environmentsPanel;
    
    [Header("Environment Prefab")]
    public GameObject environmentPrefab;
    public Transform environmentContainer;
    
    [Header("Fade Settings")]
    public float fadeDuration = 0.5f;
    
    [Header("API Settings")]
    public string apiUrl = "http://localhost:3000/environments";
    
    private CanvasGroup mainMenuCanvasGroup;
    private CanvasGroup environmentsCanvasGroup;
    private Coroutine loadingAnimationCoroutine;
    
    void Start()
    {
        mainMenuPanel.SetActive(true);
        environmentsPanel.SetActive(false);
        loadingText.gameObject.SetActive(false);
        environmentList.SetActive(false);
        
        mainMenuCanvasGroup = mainMenuPanel.GetComponent<CanvasGroup>();
        if (mainMenuCanvasGroup == null)
            mainMenuCanvasGroup = mainMenuPanel.AddComponent<CanvasGroup>();
            
        environmentsCanvasGroup = environmentsPanel.GetComponent<CanvasGroup>();
        if (environmentsCanvasGroup == null)
            environmentsCanvasGroup = environmentsPanel.AddComponent<CanvasGroup>();
        
        mainMenuCanvasGroup.alpha = 1f;
        environmentsCanvasGroup.alpha = 0f;
        
        startButton.onClick.AddListener(ShowEnvironments);
        backButton.onClick.AddListener(ShowMainMenu);
    }
    
    void ShowEnvironments()
    {
        StartCoroutine(FadeToEnvironmentsWithAPI());
    }
    
    void ShowMainMenu()
    {
        StartCoroutine(FadeTransition(environmentsPanel, mainMenuPanel, environmentsCanvasGroup, mainMenuCanvasGroup));
    }
    
    IEnumerator FadeToEnvironmentsWithAPI()
    {
        startButton.interactable = false;
        backButton.interactable = false;
        
        yield return StartCoroutine(FadeOut(mainMenuCanvasGroup));
        
        mainMenuPanel.SetActive(false);
        environmentsPanel.SetActive(true);
        loadingText.gameObject.SetActive(true);
        environmentList.SetActive(false);
        
        loadingAnimationCoroutine = StartCoroutine(LoadingAnimation());
        
        yield return StartCoroutine(FadeIn(environmentsCanvasGroup));
        
        yield return StartCoroutine(CallAPI());
        
        startButton.interactable = true;
        backButton.interactable = true;
    }
    
    IEnumerator CallAPI()
    {
        using (UnityWebRequest request = UnityWebRequest.Get(apiUrl))
        {
            yield return request.SendWebRequest();
            
            if (loadingAnimationCoroutine != null)
            {
                StopCoroutine(loadingAnimationCoroutine);
                loadingAnimationCoroutine = null;
            }
            
            if (request.result == UnityWebRequest.Result.Success)
            {
                string jsonResponse = request.downloadHandler.text;
                List<EnvironmentData> environments = JsonHelper.FromJson<EnvironmentData>(jsonResponse);
                PopulateEnvironmentList(environments);
            }
            
            loadingText.gameObject.SetActive(false);
            environmentList.SetActive(true);
        }
    }
    
    void PopulateEnvironmentList(List<EnvironmentData> environments)
    {
        foreach (Transform child in environmentContainer)
        {
            Destroy(child.gameObject);
        }
        
        foreach (EnvironmentData envData in environments)
        {
            GameObject envInstance = Instantiate(environmentPrefab, environmentContainer);
            
            TMP_Text environmentID = envInstance.transform.Find("Environment ID").GetComponent<TMP_Text>();
            Image environmentPreview = envInstance.transform.Find("Environment Preview").GetComponent<Image>();
            Button environmentButton = envInstance.GetComponent<Button>();
            
            environmentID.text = envData._id;
            
            string environmentId = envData._id;
            environmentButton.onClick.AddListener(() => StartCoroutine(LoadEnvironmentData(environmentId)));
            
            StartCoroutine(LoadImageFromURL(envData.preview, environmentPreview));
        }
    }
    
IEnumerator LoadEnvironmentData(string environmentId)
{
    string url = apiUrl + "/" + environmentId;
    
    using (UnityWebRequest request = UnityWebRequest.Get(url))
    {
        yield return request.SendWebRequest();
        
        if (request.result == UnityWebRequest.Result.Success)
        {
            string jsonResponse = request.downloadHandler.text;
            PlayerPrefs.SetString("EnvironmentData", jsonResponse);
            PlayerPrefs.SetString("OriginalEnvironmentData", jsonResponse);
            PlayerPrefs.SetString("CurrentEnvironmentId", environmentId);
            PlayerPrefs.Save();
        }
        
        SceneManager.LoadScene(1);
    }
}
    
    IEnumerator LoadImageFromURL(string url, Image targetImage)
    {
        using (UnityWebRequest request = UnityWebRequestTexture.GetTexture(url))
        {
            yield return request.SendWebRequest();
            
            if (request.result == UnityWebRequest.Result.Success)
            {
                Texture2D texture = ((DownloadHandlerTexture)request.downloadHandler).texture;
                Sprite sprite = Sprite.Create(texture, new Rect(0, 0, texture.width, texture.height), new Vector2(0.5f, 0.5f));
                targetImage.sprite = sprite;
            }
        }
    }
    
    IEnumerator LoadingAnimation()
    {
        string[] loadingStates = { "Loading .", "Loading . .", "Loading . . .", "Loading . .", "Loading ." };
        int currentState = 0;
        
        while (true)
        {
            loadingText.text = loadingStates[currentState];
            currentState = (currentState + 1) % loadingStates.Length;
            yield return new WaitForSeconds(0.5f);
        }
    }
    
    IEnumerator FadeTransition(GameObject panelToHide, GameObject panelToShow, CanvasGroup groupToHide, CanvasGroup groupToShow)
    {
        startButton.interactable = false;
        backButton.interactable = false;
        
        yield return StartCoroutine(FadeOut(groupToHide));
        
        panelToHide.SetActive(false);
        panelToShow.SetActive(true);
        
        yield return StartCoroutine(FadeIn(groupToShow));
        
        startButton.interactable = true;
        backButton.interactable = true;
    }
    
    IEnumerator FadeOut(CanvasGroup canvasGroup)
    {
        float elapsedTime = 0f;
        float startAlpha = canvasGroup.alpha;
        
        while (elapsedTime < fadeDuration)
        {
            elapsedTime += Time.deltaTime;
            canvasGroup.alpha = Mathf.Lerp(startAlpha, 0f, elapsedTime / fadeDuration);
            yield return null;
        }
        
        canvasGroup.alpha = 0f;
    }
    
    IEnumerator FadeIn(CanvasGroup canvasGroup)
    {
        float elapsedTime = 0f;
        float startAlpha = canvasGroup.alpha;
        
        while (elapsedTime < fadeDuration)
        {
            elapsedTime += Time.deltaTime;
            canvasGroup.alpha = Mathf.Lerp(startAlpha, 1f, elapsedTime / fadeDuration);
            yield return null;
        }
        
        canvasGroup.alpha = 1f;
    }
}

public static class JsonHelper
{
    public static List<T> FromJson<T>(string json)
    {
        string newJson = "{ \"array\": " + json + "}";
        Wrapper<T> wrapper = JsonUtility.FromJson<Wrapper<T>>(newJson);
        return wrapper.array;
    }
    
    [System.Serializable]
    private class Wrapper<T>
    {
        public List<T> array;
    }
}