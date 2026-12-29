extends CharacterBody3D

@export var patrol_speed: float = 4.5
@export var chase_speed: float = 11.2
@export var detection_radius: float = 14.0
@export var capture_distance: float = 1.6
@export var patrol_offset: Vector3 = Vector3(8, 0, 0)
var target: Node3D
var origin: Vector3
var patrol_target: Vector3

func _ready() -> void:
	origin = global_position
	patrol_target = origin + patrol_offset
	target = get_tree().get_first_node_in_group("hk_player") as Node3D
	# Never reset shared state here. Scene entry owns run initialization.

func _physics_process(delta: float) -> void:
	if not HkGameState.is_active():
		velocity = Vector3.ZERO
		return
	if target == null or not is_instance_valid(target):
		target = get_tree().get_first_node_in_group("hk_player") as Node3D
		return
	var to_player := target.global_position - global_position
	to_player.y = 0.0
	var dist := to_player.length()
	var can_see := _line_of_sight()
	if dist <= capture_distance and can_see:
		HkGameState.trigger_capture("dealer")
		return
	var chasing := can_see and (dist <= detection_radius or HkGameState.heat >= 75.0)
	var direction := to_player if chasing else patrol_target - global_position
	direction.y = 0.0
	if not chasing and direction.length() < 1.0:
		patrol_target = origin if patrol_target != origin else origin + patrol_offset
	direction = direction.normalized()
	var speed := chase_speed if chasing else patrol_speed
	velocity.x = move_toward(velocity.x, direction.x * speed, 30.0 * delta)
	velocity.z = move_toward(velocity.z, direction.z * speed, 30.0 * delta)
	velocity.y = velocity.y - delta * 24.0 if not is_on_floor() else -0.1
	if direction.length_squared() > 0.01:
		rotation.y = lerp_angle(rotation.y, atan2(-direction.x, -direction.z), minf(1.0, delta * 10.0))
	move_and_slide()

func _line_of_sight() -> bool:
	var ray_from := global_position + Vector3.UP
	var ray_to := target.global_position + Vector3.UP
	var q := PhysicsRayQueryParameters3D.create(ray_from, ray_to, 1)
	return get_world_3d().direct_space_state.intersect_ray(q).is_empty()
