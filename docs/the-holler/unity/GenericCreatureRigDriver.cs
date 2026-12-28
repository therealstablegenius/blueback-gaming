using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Animations.Rigging;

public class GenericCreatureRigDriver : MonoBehaviour
{
    [System.Serializable]
    public struct LimbConstraint
    {
        public TwoBoneIKConstraint ik;
        public Transform target;
        public Transform hint;
        [Range(0f, 1f)] public float baseWeight;
    }

    public List<LimbConstraint> limbs = new List<LimbConstraint>();
    public float blendSpeed = 8f;
    public bool engageLimbs = true;

    private void LateUpdate()
    {
        float blend=1f-Mathf.Exp(-blendSpeed*Time.deltaTime);
        foreach (var limb in limbs)
        {
            if (limb.ik == null) continue;
            float desired = engageLimbs ? limb.baseWeight : 0f;
            limb.ik.weight = Mathf.Lerp(limb.ik.weight, desired, blend);
        }
    }
}
