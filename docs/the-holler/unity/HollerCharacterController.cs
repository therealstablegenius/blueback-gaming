using System.Collections.Generic;
using UnityEngine;

[RequireComponent(typeof(CharacterController))]
public class HollerCharacterController : MonoBehaviour
{
    [Header("Movement")]
    public float walkSpeed = 3.2f, sprintSpeed = 5.4f, gravity = -18f, mudSpeedMultiplier = 0.72f;
    public float maxStamina = 100f, staminaDrain = 24f, staminaRecovery = 16f, slopeDrag = .35f;
    public LayerMask groundLayers = ~0;
    public Animator animator;
    [Header("Camera & Look")]
    public Transform cameraPivot;
    public float mouseSensitivity = 2f, maxLookAngle = 80f, bobFrequency = 6.5f, bobAmplitude = .045f;
    [Header("Flashlight")]
    public Light flashlight;
    public Transform flashlightPivot;
    public float flashlightLagSpeed = 10f, flickerIntensity = .12f;
    public float Stamina { get; private set; }
    private CharacterController _controller;
    private float _pitch, _verticalVelocity, _bobTimer, _baseFlashlightIntensity;
    private Vector3 _basePivotPos;
    private readonly HashSet<Collider> _mudZones = new HashSet<Collider>();
    void Awake()
    {
        _controller = GetComponent<CharacterController>();
        Stamina = maxStamina;
        if (cameraPivot != null) _basePivotPos = cameraPivot.localPosition;
        if (flashlight != null) _baseFlashlightIntensity = flashlight.intensity;
        Cursor.lockState = CursorLockMode.Locked; Cursor.visible = false;
    }
    void Update()
    {
        if (Input.GetKeyDown(KeyCode.Escape)){Cursor.lockState=CursorLockMode.None;Cursor.visible=true;}
        if (Input.GetMouseButtonDown(0)){Cursor.lockState=CursorLockMode.Locked;Cursor.visible=false;}
        if (Cursor.lockState == CursorLockMode.Locked) HandleLook();
        HandleMove(); HandleFlashlight();
    }
    void HandleLook()
    {
        transform.Rotate(Vector3.up * (Input.GetAxis("Mouse X") * mouseSensitivity));
        _pitch = Mathf.Clamp(_pitch - Input.GetAxis("Mouse Y") * mouseSensitivity, -maxLookAngle, maxLookAngle);
        if (cameraPivot != null) cameraPivot.localRotation = Quaternion.Euler(_pitch,0,0);
    }
    void HandleMove()
    {
        float dt=Time.deltaTime;
        float h=Input.GetAxisRaw("Horizontal"), v=Input.GetAxisRaw("Vertical");
        Vector3 direction=Vector3.ClampMagnitude(transform.right*h+transform.forward*v,1f);
        bool sprint=Input.GetKey(KeyCode.LeftShift)&&v>.1f&&Stamina>0f&&direction.sqrMagnitude>.01f;
        Stamina=Mathf.Clamp(Stamina+(sprint?-staminaDrain:staminaRecovery)*dt,0,maxStamina);
        float speed=sprint?sprintSpeed:walkSpeed;
        _mudZones.RemoveWhere(c=>c==null||!c.enabled||!c.gameObject.activeInHierarchy);
        if (_mudZones.Count>0) speed*=mudSpeedMultiplier;
        if (_controller.isGrounded && Physics.SphereCast(transform.position+Vector3.up*.2f,.2f,Vector3.down,out RaycastHit hit, .65f,groundLayers,QueryTriggerInteraction.Ignore))
        {
            float slope=Vector3.Angle(hit.normal,Vector3.up);
            if(slope<_controller.slopeLimit) speed*=Mathf.Lerp(1f,1f-slopeDrag,Mathf.Clamp01(slope/_controller.slopeLimit));
        }
        if(_controller.isGrounded&&_verticalVelocity<0)_verticalVelocity=-2f;
        _verticalVelocity+=gravity*dt;
        _controller.Move((direction*speed+Vector3.up*_verticalVelocity)*dt);
        if(animator!=null){Vector3 vel=_controller.velocity;vel.y=0;animator.SetFloat("Speed",vel.magnitude,.12f,dt);}
        if(cameraPivot==null)return;
        if(_controller.isGrounded&&direction.sqrMagnitude>.01f){_bobTimer+=dt*bobFrequency*(sprint?1.35f:1f);cameraPivot.localPosition=_basePivotPos+Vector3.up*Mathf.Sin(_bobTimer)*bobAmplitude;}
        else{_bobTimer=0;cameraPivot.localPosition=Vector3.Lerp(cameraPivot.localPosition,_basePivotPos,1f-Mathf.Exp(-8f*dt));}
    }
    void HandleFlashlight()
    {
        if(Input.GetKeyDown(KeyCode.F)&&flashlight!=null)flashlight.enabled=!flashlight.enabled;
        if(flashlightPivot!=null&&cameraPivot!=null)flashlightPivot.rotation=Quaternion.Slerp(flashlightPivot.rotation,cameraPivot.rotation,1f-Mathf.Exp(-flashlightLagSpeed*Time.deltaTime));
        if(flashlight!=null&&flashlight.enabled){float noise=Mathf.PerlinNoise(Time.time*9f,.37f)-.5f;flashlight.intensity=Mathf.Max(0,_baseFlashlightIntensity+noise*flickerIntensity*2f);}
    }
    void OnTriggerEnter(Collider other){if(other.CompareTag("MudZone"))_mudZones.Add(other);}
    void OnTriggerExit(Collider other){_mudZones.Remove(other);}
}
