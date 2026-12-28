using UnityEngine;

// Dedicated solver: do not also allow HollerRigController to write the same foot targets.
public class CaveFootIKSolver : MonoBehaviour
{
    [Header("Feet & Targets")]
    public Transform leftFootBone, rightFootBone, leftFootTarget, rightFootTarget;
    [Header("Raycast Settings")]
    public LayerMask groundMask;
    public float rayStartHeight = .65f, rayDistance = 1.35f, footSoleOffset = .06f;
    public float maxStepHeight = .35f, positionLerpSpeed = 16f, rotationLerpSpeed = 14f;
    public float contactHoldSeconds = .09f, maxSlopeAngle = 48f;
    private sealed class Contact { public bool has; public float missed; public Vector3 pos; public Quaternion rot; }
    private readonly Contact _left = new Contact(), _right = new Contact();
    private void LateUpdate()
    {
        UpdateFoot(leftFootBone, leftFootTarget, _left);
        UpdateFoot(rightFootBone, rightFootTarget, _right);
    }
    private void UpdateFoot(Transform bone, Transform target, Contact c)
    {
        if (bone == null || target == null || bone == target) return;
        float dt=Time.deltaTime;
        Vector3 origin = bone.position + Vector3.up * rayStartHeight;
        if (Physics.Raycast(origin, Vector3.down, out RaycastHit hit, rayDistance, groundMask, QueryTriggerInteraction.Ignore)
            && Mathf.Abs(hit.point.y-bone.position.y)<=maxStepHeight
            && Vector3.Angle(hit.normal,Vector3.up)<=maxSlopeAngle)
        {
            c.pos=hit.point+hit.normal*footSoleOffset;
            Vector3 f=Vector3.ProjectOnPlane(bone.forward,hit.normal);
            c.rot=f.sqrMagnitude>.001f?Quaternion.LookRotation(f.normalized,hit.normal):bone.rotation;
            c.has=true;c.missed=0;
        }
        else
        {
            c.missed+=dt;
            if(c.missed>contactHoldSeconds)c.has=false;
        }
        Vector3 desired=c.has?c.pos:bone.position;
        Quaternion desiredRot=c.has?c.rot:bone.rotation;
        float speed=c.has?1f:.5f;
        target.position=Vector3.Lerp(target.position,desired,1f-Mathf.Exp(-positionLerpSpeed*speed*dt));
        target.rotation=Quaternion.Slerp(target.rotation,desiredRot,1f-Mathf.Exp(-rotationLerpSpeed*speed*dt));
    }
}
