using System;
using UnityEngine;

/// <summary>
/// Model-specific rig adapter for a skinned cat model.
/// Assign the transforms from a Blender-exported armature in the Inspector.
/// Inputs are normalized semantic intents; all angular limits are configurable.
/// This component does not assume universal feline bone names.
/// </summary>
[DisallowMultipleComponent]
public sealed class DigicatRigDriver : MonoBehaviour
{
    [Serializable]
    public sealed class JointBinding
    {
        public Transform bone;
        public Vector3 localAxis = Vector3.right;
        [Range(0f, 90f)] public float maxDegrees = 20f;
        [Range(-1f, 1f)] public float sign = 1f;
        [NonSerialized] public Quaternion restLocalRotation;
    }

    [Header("Rig bindings — assign bones from the imported armature")]
    [SerializeField] private JointBinding spine = new JointBinding();
    [SerializeField] private JointBinding head = new JointBinding();
    [SerializeField] private JointBinding leftFront = new JointBinding();
    [SerializeField] private JointBinding rightFront = new JointBinding();
    [SerializeField] private JointBinding leftHind = new JointBinding();
    [SerializeField] private JointBinding rightHind = new JointBinding();

    [Header("Optional multi-joint limb chains — proximal to distal")]
    [Tooltip("If assigned, this chain replaces the matching single-bone binding above.")]
    [SerializeField] private JointBinding[] leftFrontChain = Array.Empty<JointBinding>();
    [SerializeField] private JointBinding[] rightFrontChain = Array.Empty<JointBinding>();
    [SerializeField] private JointBinding[] leftHindChain = Array.Empty<JointBinding>();
    [SerializeField] private JointBinding[] rightHindChain = Array.Empty<JointBinding>();
    [SerializeField] private JointBinding[] tailSegments = Array.Empty<JointBinding>();

    [Header("Safety")]
    [SerializeField, Range(0f, 1f)] private float outputScale = 0.65f;
    [SerializeField, Range(0f, 20f)] private float maxDegreesPerSecond = 120f;

    private bool initialized;

    private void Awake() => CaptureRestPose();

    /// <summary>Capture the imported model's neutral pose before applying brain output.</summary>
    public void CaptureRestPose()
    {
        Capture(spine);
        Capture(head);
        Capture(leftFront);
        Capture(rightFront);
        Capture(leftHind);
        Capture(rightHind);
        CaptureAll(leftFrontChain);
        CaptureAll(rightFrontChain);
        CaptureAll(leftHindChain);
        CaptureAll(rightHindChain);
        if (tailSegments != null)
            foreach (var segment in tailSegments) Capture(segment);
        initialized = true;
    }

    /// <summary>
    /// Apply bounded normalized outputs from NeuralBodyBridge.
    /// Values are expected in [-1,1], gaitPhase in [0,1], speed in [0,1].
    /// </summary>
    public void ApplySemanticPose(
        float spineFlex,
        float forelimbDrive,
        float hindlimbDrive,
        float headPitch,
        float tailCounterbalance,
        float gaitPhase,
        float speed,
        float deltaTime)
    {
        if (!initialized) CaptureRestPose();

        float dt = Mathf.Clamp(deltaTime, 0f, 0.05f);
        float phase = Mathf.Clamp01(gaitPhase) * Mathf.PI * 2f;
        float drive = Mathf.Clamp01(speed);

        Apply(spine, spineFlex, dt);
        Apply(head, headPitch, dt);

        // JointConstraintSystem already encodes the gait phase in these channels.
        // Do not multiply by another gait wave here; that would distort the cycle.
        ApplyLimb(leftFront, leftFrontChain, forelimbDrive * drive, dt);
        ApplyLimb(rightFront, rightFrontChain, -forelimbDrive * drive, dt);
        ApplyLimb(leftHind, leftHindChain, hindlimbDrive * drive, dt);
        ApplyLimb(rightHind, rightHindChain, -hindlimbDrive * drive, dt);

        if (tailSegments == null || tailSegments.Length == 0) return;
        for (int i = 0; i < tailSegments.Length; i++)
        {
            float segmentWeight = (i + 1f) / tailSegments.Length;
            float wave = Mathf.Sin(phase - i * 0.35f);
            Apply(tailSegments[i], tailCounterbalance * segmentWeight + wave * drive * 0.12f, dt);
        }
    }

    /// <summary>
    /// Apply semantic body pose and per-limb gait signals in one pass.
    /// This avoids applying the same limb transforms twice in one frame.
    /// </summary>
    public void ApplySemanticPoseWithGait(
        float spineFlex,
        float forelimbDrive,
        float hindlimbDrive,
        float headPitch,
        float tailCounterbalance,
        float gaitPhase,
        float speed,
        float leftFrontSignal,
        float rightFrontSignal,
        float leftHindSignal,
        float rightHindSignal,
        float deltaTime)
    {
        if (!initialized) CaptureRestPose();

        float dt = Mathf.Clamp(deltaTime, 0f, 0.05f);
        float phase = Mathf.Clamp01(gaitPhase) * Mathf.PI * 2f;
        float drive = Mathf.Clamp01(speed);
        const float gaitOffsetScale = 0.2f;

        Apply(spine, spineFlex, dt);
        Apply(head, headPitch, dt);
        float frontBase = Mathf.Clamp(forelimbDrive, -1f, 1f) * drive;
        float hindBase = Mathf.Clamp(hindlimbDrive, -1f, 1f) * drive;
        ApplyLimb(leftFront, leftFrontChain, Mathf.Clamp(frontBase + leftFrontSignal * gaitOffsetScale, -1f, 1f), dt);
        ApplyLimb(rightFront, rightFrontChain, Mathf.Clamp(-frontBase + rightFrontSignal * gaitOffsetScale, -1f, 1f), dt);
        ApplyLimb(leftHind, leftHindChain, Mathf.Clamp(hindBase + leftHindSignal * gaitOffsetScale, -1f, 1f), dt);
        ApplyLimb(rightHind, rightHindChain, Mathf.Clamp(-hindBase + rightHindSignal * gaitOffsetScale, -1f, 1f), dt);

        if (tailSegments == null || tailSegments.Length == 0) return;
        for (int i = 0; i < tailSegments.Length; i++)
        {
            float segmentWeight = (i + 1f) / tailSegments.Length;
            float wave = Mathf.Sin(phase - i * 0.35f);
            Apply(tailSegments[i], tailCounterbalance * segmentWeight + wave * drive * 0.12f, dt);
        }
    }

    /// <summary>
    /// Apply per-limb stance/swing signals from QuadrupedGaitCoordinator.
    /// This is a bounded prototype offset, not a calibrated feline gait solution.
    /// </summary>
    public void ApplyQuadrupedGaitOffsets(
        float leftFrontSignal,
        float rightFrontSignal,
        float leftHindSignal,
        float rightHindSignal,
        float forelimbDrive,
        float hindlimbDrive,
        float speed,
        float deltaTime)
    {
        if (!initialized) CaptureRestPose();
        float dt = Mathf.Clamp(deltaTime, 0f, 0.05f);
        const float gaitOffsetScale = 0.2f;
        float drive = Mathf.Clamp01(speed);
        float frontBase = Mathf.Clamp(forelimbDrive, -1f, 1f) * drive;
        float hindBase = Mathf.Clamp(hindlimbDrive, -1f, 1f) * drive;
        ApplyLimb(leftFront, leftFrontChain, Mathf.Clamp(frontBase + leftFrontSignal * gaitOffsetScale, -1f, 1f), dt);
        ApplyLimb(rightFront, rightFrontChain, Mathf.Clamp(-frontBase + rightFrontSignal * gaitOffsetScale, -1f, 1f), dt);
        ApplyLimb(leftHind, leftHindChain, Mathf.Clamp(hindBase + leftHindSignal * gaitOffsetScale, -1f, 1f), dt);
        ApplyLimb(rightHind, rightHindChain, Mathf.Clamp(-hindBase + rightHindSignal * gaitOffsetScale, -1f, 1f), dt);
    }

    public void ReturnToRest(float deltaTime)
    {
        if (!initialized) return;
        float dt = Mathf.Clamp(deltaTime, 0f, 0.05f);
        Apply(spine, 0f, dt);
        Apply(head, 0f, dt);
        ApplyLimb(leftFront, leftFrontChain, 0f, dt);
        ApplyLimb(rightFront, rightFrontChain, 0f, dt);
        ApplyLimb(leftHind, leftHindChain, 0f, dt);
        ApplyLimb(rightHind, rightHindChain, 0f, dt);
        if (tailSegments != null)
            foreach (var segment in tailSegments) Apply(segment, 0f, dt);
    }

    private void ApplyLimb(JointBinding fallback, JointBinding[] chain, float value, float deltaTime)
    {
        if (chain != null && chain.Length > 0)
        {
            foreach (var joint in chain) Apply(joint, value, deltaTime);
        }
        else
        {
            Apply(fallback, value, deltaTime);
        }
    }

    private void CaptureAll(JointBinding[] bindings)
    {
        if (bindings == null) return;
        foreach (var binding in bindings) Capture(binding);
    }

    private void Capture(JointBinding binding)
    {
        if (binding != null && binding.bone != null)
            binding.restLocalRotation = binding.bone.localRotation;
    }

    private void Apply(JointBinding binding, float normalized, float deltaTime)
    {
        if (binding == null || binding.bone == null) return;
        float value = Mathf.Clamp(normalized, -1f, 1f) * outputScale;
        float degrees = value * Mathf.Clamp(binding.maxDegrees, 0f, 90f) *
                        Mathf.Clamp(binding.sign, -1f, 1f);
        Vector3 axis = binding.localAxis.sqrMagnitude > 0.0001f
            ? binding.localAxis.normalized : Vector3.right;
        Quaternion target = binding.restLocalRotation * Quaternion.AngleAxis(degrees, axis);
        float maxStep = maxDegreesPerSecond * Mathf.Clamp(deltaTime, 0f, 0.05f);
        binding.bone.localRotation = Quaternion.RotateTowards(
            binding.bone.localRotation, target, maxStep);
    }
}
