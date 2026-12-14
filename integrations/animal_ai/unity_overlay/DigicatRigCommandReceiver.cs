using System;
using UnityEngine;

/// <summary>
/// Unity-side receiver for serialized NeuralBodyBridge commands.
/// A transport (local brain runtime, WebSocket, or test harness) calls ApplyCommandJson.
/// This component intentionally does not implement networking or assume a transport.
/// </summary>
[DisallowMultipleComponent]
public sealed class DigicatRigCommandReceiver : MonoBehaviour
{
    [Serializable]
    private sealed class CommandEnvelope
    {
        public int sequence;
        public string intent;
        public JointIntent jointIntent;
        public Locomotion locomotion;
        public LimbGaitIntent limbGaitIntent;
    }

    [Serializable]
    private sealed class JointIntent
    {
        public float spineFlex;
        public float forelimbDrive;
        public float hindlimbDrive;
        public float headPitch;
        public float tailCounterbalance;
    }

    [Serializable]
    private sealed class Locomotion
    {
        public string gait;
        public float speed;
        public float gaitPhase;
    }

    [Serializable]
    private sealed class LimbSignal
    {
        public float phase;
        public float stance;
        public float swing;
    }

    [Serializable]
    private sealed class LimbSet
    {
        public LimbSignal leftFront;
        public LimbSignal rightFront;
        public LimbSignal leftHind;
        public LimbSignal rightHind;
    }

    [Serializable]
    private sealed class LimbGaitIntent
    {
        public string gait;
        public bool active;
        public float speed;
        public LimbSet limbs;
    }

    [SerializeField] private DigicatRigDriver rigDriver;
    [SerializeField, Range(0.01f, 0.5f)] private float commandTimeoutSeconds = 0.15f;

    private float lastCommandTime;
    private int lastSequence = -1;
    private bool hasCommand;

    public int LastSequence => lastSequence;
    public bool HasCommand => hasCommand;

    private void Reset()
    {
        rigDriver = GetComponent<DigicatRigDriver>();
    }

    private void Awake()
    {
        if (rigDriver == null) rigDriver = GetComponent<DigicatRigDriver>();
    }

    /// <summary>Accepts one JSON command emitted by NeuralBodyBridge.step().</summary>
    public bool ApplyCommandJson(string json)
    {
        if (string.IsNullOrWhiteSpace(json) || rigDriver == null) return false;

        CommandEnvelope command;
        try
        {
            command = JsonUtility.FromJson<CommandEnvelope>(json);
        }
        catch (Exception exception)
        {
            Debug.LogWarning("DIGI-CAT rig command JSON rejected: " + exception.Message);
            return false;
        }

        if (command == null || command.jointIntent == null || command.locomotion == null)
            return false;
        if (command.sequence <= lastSequence) return false;

        // Apply limb targets once per frame so rate limits are not consumed twice.
        if (command.limbGaitIntent != null && command.limbGaitIntent.active &&
            command.limbGaitIntent.limbs != null)
        {
            var limbs = command.limbGaitIntent.limbs;
            rigDriver.ApplySemanticPoseWithGait(
                ClampSigned(command.jointIntent.spineFlex),
                ClampSigned(command.jointIntent.forelimbDrive),
                ClampSigned(command.jointIntent.hindlimbDrive),
                ClampSigned(command.jointIntent.headPitch),
                ClampSigned(command.jointIntent.tailCounterbalance),
                Mathf.Clamp01(command.locomotion.gaitPhase),
                Mathf.Clamp01(command.locomotion.speed),
                LimbSignalValue(limbs.leftFront),
                LimbSignalValue(limbs.rightFront),
                LimbSignalValue(limbs.leftHind),
                LimbSignalValue(limbs.rightHind),
                Time.deltaTime);
        }
        else
        {
            // Backward-compatible path for older command producers.
            rigDriver.ApplySemanticPose(
                ClampSigned(command.jointIntent.spineFlex),
                ClampSigned(command.jointIntent.forelimbDrive),
                ClampSigned(command.jointIntent.hindlimbDrive),
                ClampSigned(command.jointIntent.headPitch),
                ClampSigned(command.jointIntent.tailCounterbalance),
                Mathf.Clamp01(command.locomotion.gaitPhase),
                Mathf.Clamp01(command.locomotion.speed),
                Time.deltaTime);
        }

        lastSequence = command.sequence;
        lastCommandTime = Time.unscaledTime;
        hasCommand = true;
        return true;
    }

    private void Update()
    {
        if (!hasCommand) return;
        if (Time.unscaledTime - lastCommandTime > commandTimeoutSeconds)
        {
            rigDriver.ReturnToRest(Time.deltaTime);
            hasCommand = false;
        }
    }

    private static float LimbSignalValue(LimbSignal signal)
    {
        if (signal == null) return 0f;
        return Mathf.Clamp01(signal.stance) - Mathf.Clamp01(signal.swing);
    }

    private static float ClampSigned(float value)
    {
        return float.IsNaN(value) || float.IsInfinity(value)
            ? 0f : Mathf.Clamp(value, -1f, 1f);
    }
}
