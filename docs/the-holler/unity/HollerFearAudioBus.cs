using UnityEngine;
using UnityEngine.Audio;

public class HollerFearAudioBus : MonoBehaviour
{
    public AudioMixer targetMixer;
    public string dreadParam = "DreadNormalized";
    public string widthParam = "CaveWidth";
    [Range(0f, 1f)] public float dread;
    public float smoothTime = 0.25f;

    private float _currentDread;
    private float _vel;

    private void Update()
    {
        _currentDread = Mathf.SmoothDamp(_currentDread, dread, ref _vel, smoothTime);
        float width = Mathf.Lerp(1f, 0.35f, _currentDread * _currentDread);
        targetMixer?.SetFloat(dreadParam, _currentDread);
        targetMixer?.SetFloat(widthParam, width);
    }
}
