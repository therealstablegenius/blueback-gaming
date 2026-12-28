using UnityEngine;

/// <summary>Two-source, six-region crossfade for the original 90-second
/// THE HOLLER environmental recording. Assign the MP3 or WAV to soundscape,
/// keep dialogue/action Foley on separate mixer channels.</summary>
public class HollerSoundscapeMixer : MonoBehaviour
{
    public enum Region { Westport, CaveMouth, Chamber, Seals, Battle, Dawn }
    public AudioClip soundscape;
    public AudioSource channelA, channelB;
    [Range(0f,1f)] public float masterVolume=.72f;
    [Range(.1f,3f)] public float crossfadeSeconds=1.15f;
    public Region initialRegion=Region.Westport;
    private AudioSource _current,_next;
    private Region _region;
    private float _fadeElapsed, _oldStartVolume;
    private bool _crossfading, _ready;

    void Start()
    {
        if(soundscape==null||channelA==null||channelB==null||channelA==channelB||soundscape.length<89f)return;
        foreach(AudioSource source in new[]{channelA,channelB})
        {
            source.playOnAwake=false;source.loop=false;source.spatialBlend=0;
            source.clip=soundscape;source.Stop();source.volume=0;
        }
        _current=channelA;_next=channelB;_ready=true;_region=initialRegion;StartRegion(_current,_region,masterVolume);
    }

    public void SetRegion(Region nextRegion)
    {
        if(!_ready){initialRegion=nextRegion;return;}
        if(nextRegion==_region)return;
        if(_crossfading)
        {
            _current.Stop();
            AudioSource swap=_current;_current=_next;_next=swap;
            _crossfading=false;
        }
        _region=nextRegion;
        BeginCrossfade();
    }

    private void Update()
    {
        if(!_ready)return;
        float duration=Mathf.Max(.1f,crossfadeSeconds);
        if(_crossfading)
        {
            _fadeElapsed+=Time.unscaledDeltaTime;
            float t=Mathf.Clamp01(_fadeElapsed/duration);
            _current.volume=_oldStartVolume*(1f-t);
            _next.volume=masterVolume*t;
            if(t>=1f){_current.Stop();AudioSource swap=_current;_current=_next;_next=swap;_crossfading=false;}
            return;
        }
        float end=Mathf.Min(soundscape.length,((int)_region+1)*15f);
        if(!_current.isPlaying || _current.time>=end-duration)BeginCrossfade();
        else _current.volume=Mathf.MoveTowards(_current.volume,masterVolume,Time.unscaledDeltaTime);
    }

    private void BeginCrossfade()
    {
        _oldStartVolume=_current.volume;_fadeElapsed=0f;StartRegion(_next,_region,0f);_crossfading=true;
    }
    private void StartRegion(AudioSource source,Region region,float volume)
    {
        source.Stop();source.clip=soundscape;source.timeSamples=Mathf.Clamp(Mathf.RoundToInt((int)region*15f*soundscape.frequency),0,soundscape.samples-1);
        source.volume=volume;source.Play();
    }
    void OnDisable(){if(channelA!=null)channelA.Stop();if(channelB!=null)channelB.Stop();_ready=false;}
}
