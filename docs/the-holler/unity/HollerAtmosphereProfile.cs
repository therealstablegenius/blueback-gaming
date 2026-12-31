using UnityEngine;

public class HollerAtmosphereProfile : MonoBehaviour
{
    public Light flashlight;
    public Color wetShadowColor = new Color32(0x13, 0x17, 0x16, 255);
    public Color coldMistColor = new Color32(0x5A, 0x6E, 0x6C, 255);
    public Color amberBeamColor = new Color32(0xC9, 0x8A, 0x4B, 255);
    public float fogDensity = 0.045f;

    private void OnEnable()
    {
        RenderSettings.fog = true;
        RenderSettings.fogMode = FogMode.ExponentialSquared;
        RenderSettings.fogColor = coldMistColor;
        RenderSettings.fogDensity = fogDensity;
        RenderSettings.ambientLight = wetShadowColor * 1.4f;

        if (flashlight != null)
            flashlight.color = amberBeamColor;
    }
}
