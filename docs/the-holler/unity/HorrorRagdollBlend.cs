using System.Collections;
using UnityEngine;
using UnityEngine.Animations.Rigging;

/// <summary>Unity 6. Freeze current bone pose and fade every rig layer from
/// its own weight before transferring the root's velocity to ragdoll physics.</summary>
public class HorrorRagdollBlend : MonoBehaviour
{
    public Animator animator;
    public RigBuilder rigBuilder;
    public CharacterController characterController;
    public HollerCharacterController movement;
    public HollerRigController rigDriver;
    public GenericCreatureRigDriver creatureRig;
    public CaveFootIKSolver footIK;
    public Rigidbody[] ragdollBodies;
    public Collider[] ragdollColliders;
    public float blendOutDuration = 0.15f;
    public float hitStopDuration = 0f;
    public bool IsDead { get; private set; }

    private void Awake() { SetRagdollActive(false); }

    public void TriggerDeath(Vector3 impactForce, Vector3 impactPoint)
    {
        if (IsDead) return;
        IsDead = true;
        StartCoroutine(DeathRoutine(impactForce, impactPoint));
    }

    private IEnumerator DeathRoutine(Vector3 impactForce, Vector3 impactPoint)
    {
        Vector3 inheritedVelocity = characterController != null ? characterController.velocity : Vector3.zero;
        if (movement != null) movement.enabled = false;
        if (rigDriver != null) rigDriver.enabled = false;
        if (creatureRig != null) creatureRig.enabled = false;
        if (footIK != null) footIK.enabled = false;
        if (characterController != null) characterController.enabled = false;
        if (animator != null) animator.applyRootMotion = false;

        float initialSpeed = animator != null ? animator.speed : 1f;
        if (hitStopDuration > 0f && animator != null)
        {
            animator.speed = 0f;
            yield return new WaitForSecondsRealtime(hitStopDuration);
            animator.speed = initialSpeed;
        }

        int count = rigBuilder != null ? rigBuilder.layers.Count : 0;
        var weights = new float[count];
        for (int i = 0; i < count; i++)
        {
            var rig = rigBuilder.layers[i].rig;
            weights[i] = rig != null ? rig.weight : 0f;
        }

        float elapsed = 0f, duration = Mathf.Max(0f, blendOutDuration);
        while (elapsed < duration)
        {
            elapsed += Time.deltaTime;
            float t = Mathf.SmoothStep(0f, 1f, Mathf.Clamp01(elapsed / duration));
            for (int i = 0; i < count; i++)
            {
                var rig = rigBuilder.layers[i].rig;
                if (rig != null) rig.weight = Mathf.Lerp(weights[i], 0f, t);
            }
            yield return null;
        }

        for (int i = 0; i < count; i++)
            if (rigBuilder.layers[i].rig != null) rigBuilder.layers[i].rig.weight = 0f;
        if (animator != null) animator.enabled = false;
        if (rigBuilder != null) rigBuilder.enabled = false;
        Physics.SyncTransforms();
        SetRagdollActive(true);

        Rigidbody closest = null;
        float bestDist = float.PositiveInfinity;
        if (ragdollBodies != null)
        {
            foreach (var rb in ragdollBodies)
            {
                if (rb == null) continue;
                rb.linearVelocity = inheritedVelocity;
                rb.angularVelocity = Vector3.zero;
                float d = (rb.worldCenterOfMass - impactPoint).sqrMagnitude;
                if (d < bestDist) { bestDist = d; closest = rb; }
            }
        }

        if (closest != null)
            closest.AddForceAtPosition(impactForce, impactPoint, ForceMode.Impulse);
    }

    private void SetRagdollActive(bool active)
    {
        if (ragdollColliders != null)
            foreach (var col in ragdollColliders)
                if (col != null) col.enabled = active;
        if (ragdollBodies != null)
            foreach (var rb in ragdollBodies)
            {
                if (rb == null) continue;
                rb.isKinematic = !active;
                rb.useGravity = active;
                rb.detectCollisions = active;
            }
    }
}
