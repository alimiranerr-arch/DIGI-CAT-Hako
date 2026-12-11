using System;
using System.Linq;
using System.Runtime.InteropServices;
using UnityEngine;
using Unity.MLAgents.Actuators;
using Unity.MLAgents.Sensors;

[Serializable]
public sealed class DigicatWebObservation
{
    public float health;
    public float reward;
    public float velocityX;
    public float velocityY;
    public float velocityZ;
    public float[] rayFractions;
    public string[] rayTags;
}

/// <summary>
/// Browser-only adapter: forwards the original Animal-AI agent observations to the
/// existing DIGI-CAT JavaScript brain and returns its two discrete movement actions.
/// It does not replace arena logic, physics, sensors, rewards or episode handling.
/// </summary>
[DisallowMultipleComponent]
public sealed class DigicatWebBrainBridge : MonoBehaviour
{
#if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")]
    private static extern int DigicatGetAction(string observationJson);
#endif

    private TrainingAgent agent;
    private Rigidbody body;
    private float previousReward;

    private void Awake()
    {
        agent = GetComponent<TrainingAgent>();
        body = GetComponent<Rigidbody>();
        if (agent != null) previousReward = agent.GetCumulativeReward();
    }

    public static bool TryGetAction(TrainingAgent source, ActionSegment<int> output)
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        if (source == null || output.Length < 2) return false;
        var bridge = source.GetComponent<DigicatWebBrainBridge>();
        if (bridge == null) bridge = source.gameObject.AddComponent<DigicatWebBrainBridge>();
        return bridge.ReadBrowserAction(output);
#else
        return false;
#endif
    }

#if UNITY_WEBGL && !UNITY_EDITOR
    private bool ReadBrowserAction(ActionSegment<int> output)
    {
        if (agent == null) return false;

        var rayFractions = Array.Empty<float>();
        var rayTags = Array.Empty<string>();
        var raySensor = GetComponent<RayPerceptionSensorComponent3D>();
        if (raySensor != null)
        {
            var input = raySensor.GetRayPerceptionInput();
            var result = RayPerceptionSensor.Perceive(input, false);
            rayFractions = result.RayOutputs.Select(x => x.HitFraction).ToArray();
            rayTags = result.RayOutputs.Select(x => x.HitGameObject != null ? x.HitGameObject.tag : "None").ToArray();
        }

        float rewardNow = agent.GetCumulativeReward();
        float rewardDelta = rewardNow - previousReward;
        // ML-Agents resets cumulative reward at episode boundaries; ignore that reset jump.
        if (Mathf.Abs(rewardDelta) > 1f) rewardDelta = 0f;
        var velocity = body != null ? transform.InverseTransformDirection(body.linearVelocity) : Vector3.zero;
        var observation = new DigicatWebObservation
        {
            health = agent.health,
            reward = rewardDelta,
            velocityX = velocity.x,
            velocityY = velocity.y,
            velocityZ = velocity.z,
            rayFractions = rayFractions,
            rayTags = rayTags
        };
        previousReward = rewardNow;

        int packed;
        try
        {
            packed = DigicatGetAction(JsonUtility.ToJson(observation));
        }
        catch (Exception ex)
        {
            Debug.LogWarning("DIGI-CAT browser brain bridge is not ready: " + ex.Message);
            return false;
        }

        // Zero means the JavaScript module has not finished loading yet.
        if (packed <= 0) return false;
        packed -= 1;
        output[0] = packed & 3;
        output[1] = (packed >> 2) & 3;
        return true;
    }
#endif
}

/// <summary>Sets ML-Agents to HeuristicOnly so the browser brain supplies actions.</summary>
public sealed class DigicatWebBrainInstaller : MonoBehaviour
{
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    private static void Install()
    {
        if (FindObjectOfType<DigicatWebBrainInstaller>() != null) return;
        var host = new GameObject("DIGI-CAT Web Brain Installer");
        DontDestroyOnLoad(host);
        host.AddComponent<DigicatWebBrainInstaller>();
    }

    private void Update()
    {
        var agents = FindObjectsByType<TrainingAgent>(FindObjectsSortMode.None);
        foreach (var agent in agents)
        {
            if (agent == null || !agent.gameObject.activeInHierarchy) continue;
            if (agent.GetComponent<DigicatWebBrainBridge>() == null)
                agent.gameObject.AddComponent<DigicatWebBrainBridge>();

#if UNITY_WEBGL && !UNITY_EDITOR
            var behavior = agent.GetComponent<Unity.MLAgents.Policies.BehaviorParameters>();
            if (behavior != null)
                behavior.BehaviorType = Unity.MLAgents.Policies.BehaviorType.HeuristicOnly;

            // Animal-AI's stock prefab uses a 5-step decision period. The Python
            // adapter decides on every environment step, so keep browser cadence equivalent.
            var requester = agent.GetComponent<Unity.MLAgents.DecisionRequester>();
            if (requester != null)
                requester.DecisionPeriod = 1;
#endif
        }
    }
}
