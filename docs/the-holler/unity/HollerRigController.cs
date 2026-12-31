using UnityEngine;
using UnityEngine.Animations.Rigging;

// Root driver; the ModelRig contains Animator + RigBuilder, and RigTargets is its sibling.
[DefaultExecutionOrder(80)]
public class HollerRigController : MonoBehaviour
{
    [Header("Rig Layers")]
    public Rig headLookRig;
    public Rig flashlightGripRig;
    public Rig footRig;
    public bool useDedicatedFootIK = true;
    [Header("Targets")]
    public Transform headLookTarget;
    public Transform cameraReference;
    public Transform flashlightGripTarget;
    public Transform flashlightReference;
    public float lookDistance = 12f;
    [Header("Foot Planting")]
    public Transform leftFootBone;
    public Transform rightFootBone;
    public Transform leftFootTarget;
    public Transform rightFootTarget;
    public LayerMask groundLayers;
    public float rayHeight = .45f, rayDistance = 1.2f, soleOffset = .055f, footBlend = 14f;
    [Header("Tension / Weights")]
    [Range(0f, 1f)] public float dreadLevel = 0.25f;
    public float blendSpeed = 6f;
    public bool holdingFlashlight = true;
    public float breathingFrequency = 1.25f;
    public float panicSway = .012f;

    private void LateUpdate()
    {
        float t = Time.time, blend = 1f - Mathf.Exp(-blendSpeed * Time.deltaTime);
        if (headLookTarget != null && cameraReference != null)
            headLookTarget.position = cameraReference.position + cameraReference.forward * lookDistance;
        float targetHeadWeight = Mathf.Lerp(.35f, .85f, dreadLevel);
        if (headLookRig != null) headLookRig.weight = Mathf.Lerp(headLookRig.weight, targetHeadWeight, blend);
        if (flashlightGripRig != null) flashlightGripRig.weight = Mathf.Lerp(flashlightGripRig.weight, holdingFlashlight ? 1f : 0f, blend);
        if (flashlightGripTarget != null && flashlightReference != null && flashlightGripTarget != flashlightReference)
        {
            Vector3 sway=flashlightReference.right*(Mathf.Sin(t*breathingFrequency)*panicSway*dreadLevel)
                        +flashlightReference.up*(Mathf.Sin(t*breathingFrequency*1.4f)*panicSway*.6f);
            flashlightGripTarget.position=Vector3.Lerp(flashlightGripTarget.position,flashlightReference.position+sway,blend);
            flashlightGripTarget.rotation=Quaternion.Slerp(flashlightGripTarget.rotation,flashlightReference.rotation,blend);
        }
        if (!useDedicatedFootIK)
        {
            bool left = Plant(leftFootBone, leftFootTarget);
            bool right = Plant(rightFootBone, rightFootTarget);
            if (footRig != null) footRig.weight = Mathf.Lerp(footRig.weight, left && right ? 1f : .35f, blend);
        }
    }

    private bool Plant(Transform bone, Transform target)
    {
        if (bone == null || target == null || bone == target) return false;
        // Targets must not be parented beneath the constrained bones.
        Ray ray = new Ray(bone.position + Vector3.up * rayHeight, Vector3.down);
        if (!Physics.Raycast(ray, out RaycastHit hit, rayDistance, groundLayers, QueryTriggerInteraction.Ignore))
            return false;
        float k = 1f - Mathf.Exp(-footBlend*Time.deltaTime);
        target.position = Vector3.Lerp(target.position, hit.point + hit.normal*soleOffset, k);
        Vector3 forward = Vector3.ProjectOnPlane(transform.forward, hit.normal);
        if (forward.sqrMagnitude > .001f)
            target.rotation = Quaternion.Slerp(target.rotation, Quaternion.LookRotation(forward.normalized, hit.normal), k);
        return true;
    }
}
