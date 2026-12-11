using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Networking;
using GLTFast;

/// <summary>
/// Replaces Animal-AI's primitive animal mesh with the DIGI-CAT GLB model.
/// Keeps the original TrainingAgent, Rigidbody, colliders, sensors and ML-Agents
/// components intact so the environment continues to control the same agent.
/// </summary>
[DisallowMultipleComponent]
public sealed class DigicatCatAgentVisual : MonoBehaviour
{
    [SerializeField] private string modelRelativePath = "DIGICAT/cat.glb";
    [SerializeField, Range(0.1f, 2f)] private float targetLargestDimension = 0.9f;

    private GltfImport gltfImport;
    private bool loading;

    private async void Start()
    {
        // Stop Animal-AI's Start() skin selector from restoring its panda/pig/hedgehog mesh.
        var skinManager = GetComponent<AnimalSkinManager>();
        if (skinManager != null) skinManager.enabled = false;

        // Hide only the old visual. Physics, cameras, sensors and agent logic stay enabled.
        foreach (var renderer in GetComponents<Renderer>())
            renderer.enabled = false;

        await LoadCatModel();
    }

    private async Task LoadCatModel()
    {
        if (loading) return;
        loading = true;

#if UNITY_WEBGL && !UNITY_EDITOR
        string path = Application.streamingAssetsPath.TrimEnd('/') + "/" + modelRelativePath;
#else
        string path = Path.Combine(Application.streamingAssetsPath, modelRelativePath);
        if (!File.Exists(path))
        {
            Debug.LogError($"DIGI-CAT model file not found: {path}");
            loading = false;
            return;
        }
#endif

        try
        {
            byte[] bytes = await ReadModelBytes(path);
            gltfImport = new GltfImport();
            bool loaded = await gltfImport.LoadGltfBinary(bytes, new Uri(path));
            if (!loaded)
            {
                Debug.LogError("DIGI-CAT cat.glb could not be imported by glTFast.");
                gltfImport.Dispose();
                gltfImport = null;
                return;
            }

            var modelRoot = new GameObject("DIGI-CAT-CatModel");
            modelRoot.transform.SetParent(transform, false);
            bool instantiated = await gltfImport.InstantiateMainSceneAsync(modelRoot.transform);
            if (!instantiated)
            {
                Debug.LogError("DIGI-CAT cat.glb loaded but its main scene could not be instantiated.");
                Destroy(modelRoot);
                return;
            }

            FitModelToAgent(modelRoot.transform);
            Debug.Log("DIGI-CAT cat model attached to the Animal-AI TrainingAgent.");
        }
        catch (Exception ex)
        {
            Debug.LogException(ex);
        }
        finally
        {
            loading = false;
        }
    }

    private async Task<byte[]> ReadModelBytes(string path)
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        using (var request = UnityWebRequest.Get(path))
        {
            var operation = request.SendWebRequest();
            var completion = new TaskCompletionSource<bool>();
            operation.completed += _ => completion.TrySetResult(true);
            await completion.Task;
            if (request.result != UnityWebRequest.Result.Success)
                throw new IOException($"Could not download DIGI-CAT cat model: {request.error}");
            return request.downloadHandler.data;
        }
#else
        return await File.ReadAllBytesAsync(path);
#endif
    }

    private void FitModelToAgent(Transform modelRoot)
    {
        var renderers = modelRoot.GetComponentsInChildren<Renderer>(true);
        if (renderers.Length == 0)
        {
            Debug.LogWarning("DIGI-CAT model has no renderers; check the GLB asset.");
            return;
        }

        Bounds bounds = renderers[0].bounds;
        foreach (var renderer in renderers.Skip(1))
            bounds.Encapsulate(renderer.bounds);

        float largest = Mathf.Max(bounds.size.x, bounds.size.y, bounds.size.z);
        if (largest > 0.0001f)
        {
            float scale = targetLargestDimension / largest;
            modelRoot.localScale *= scale;
        }

        // Recalculate after scaling, then place the model's bottom at the agent origin.
        bounds = renderers[0].bounds;
        foreach (var renderer in renderers.Skip(1))
            bounds.Encapsulate(renderer.bounds);

        Vector3 worldOffset = new Vector3(
            transform.position.x - bounds.center.x,
            transform.position.y - bounds.min.y,
            transform.position.z - bounds.center.z
        );
        modelRoot.position += worldOffset;
    }

    private void OnDestroy()
    {
        // Keep imported resources alive while this agent exists; release them with the agent.
        gltfImport?.Dispose();
        gltfImport = null;
    }
}

/// <summary>
/// Automatically attaches the DIGI-CAT visual to each Animal-AI agent created by an arena.
/// </summary>
public sealed class DigicatCatAgentVisualInstaller : MonoBehaviour
{
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    private static void Install()
    {
        if (FindObjectOfType<DigicatCatAgentVisualInstaller>() != null) return;
        var host = new GameObject("DIGI-CAT Visual Installer");
        DontDestroyOnLoad(host);
        host.AddComponent<DigicatCatAgentVisualInstaller>();
    }

    private void Update()
    {
        var agents = FindObjectsByType<TrainingAgent>(FindObjectsSortMode.None);
        foreach (var agent in agents)
        {
            if (agent == null || !agent.gameObject.activeInHierarchy) continue;
            if (agent.GetComponent<DigicatCatAgentVisual>() == null)
                agent.gameObject.AddComponent<DigicatCatAgentVisual>();
        }
    }
}
