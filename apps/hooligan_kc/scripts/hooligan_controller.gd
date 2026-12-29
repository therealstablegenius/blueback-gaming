extends CharacterBody3D

@export var walk_speed: float = 7.5
@export var sprint_speed: float = 12.5
@export var dash_speed: float = 22.0
@export var dash_duration: float = 0.16
@export var gravity: float = 24.0

@onready var pivot: Node3D = $CameraPivot
@onready var arm: SpringArm3D = $CameraPivot/SpringArm3D
@onready var visual: Node3D = $Visual
@onready var interact_area: Area3D = $InteractArea
var _dash_timer: float = 0.0
var _dash_cooldown: float = 0.0
var _dash_dir: Vector3 = Vector3.ZERO

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED and HkGameState.is_active():
		pivot.rotate_y(-event.relative.x * 0.003)
		arm.rotation.x = clampf(arm.rotation.x - event.relative.y * 0.003, -0.9, 0.2)

func _physics_process(delta: float) -> void:
	if not HkGameState.is_active():
		velocity = Vector3.ZERO
		return
	if not is_on_floor():
		velocity.y -= gravity * delta
	elif Input.is_action_just_pressed("jump"):
		velocity.y = 10.5
	var dir := _get_move_input()
	_dash_cooldown = maxf(0.0, _dash_cooldown - delta)
	if Input.is_action_just_pressed("dash") and _dash_cooldown <= 0.0 and HkGameState.stamina >= 20.0:
		_dash_dir = dir if dir.length_squared() > 0.01 else -visual.global_transform.basis.z
		_dash_dir.y = 0.0
		_dash_dir = _dash_dir.normalized()
		_dash_timer = dash_duration
		_dash_cooldown = 0.8
		HkGameState.stamina -= 20.0
	if _dash_timer > 0.0:
		_dash_timer -= delta
		velocity.x = _dash_dir.x * dash_speed
		velocity.z = _dash_dir.z * dash_speed
	else:
		var sprinting := Input.is_action_pressed("sprint") and HkGameState.stamina > 1.0 and dir.length_squared() > 0.01
		var speed := sprint_speed if sprinting else walk_speed
		HkGameState.stamina = clampf(HkGameState.stamina + (-22.0 if sprinting else 16.0) * delta, 0.0, 100.0)
		velocity.x = move_toward(velocity.x, dir.x * speed, 65.0 * delta)
		velocity.z = move_toward(velocity.z, dir.z * speed, 65.0 * delta)
	if dir.length_squared() > 0.01:
		visual.rotation.y = lerp_angle(visual.rotation.y, atan2(-dir.x, -dir.z), minf(1.0, 14.0 * delta))
	move_and_slide()
	if Input.is_action_just_pressed("interact"):
		_try_interact()

func _get_move_input() -> Vector3:
	var v := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var forward := -pivot.global_transform.basis.z
	forward.y = 0.0
	var right := pivot.global_transform.basis.x
	right.y = 0.0
	# Input.get_vector returns NEGATIVE Y for the forward action.
	return (right.normalized() * v.x - forward.normalized() * v.y).normalized()

func _try_interact() -> void:
	var nearest: Node3D
	var distance := INF
	for body in interact_area.get_overlapping_bodies():
		if not body.has_method("rob_stash") and not body.has_method("bank_loot") and not body.has_method("interact_objective"):
			continue
		if body.has_method("is_available") and not bool(body.call("is_available")):
			continue
		var d := global_position.distance_squared_to(body.global_position)
		if d < distance:
			nearest = body
			distance = d
	if nearest == null:
		return
	if nearest.has_method("rob_stash"):
		nearest.call("rob_stash")
	elif nearest.has_method("bank_loot"):
		nearest.call("bank_loot")
	elif nearest.has_method("interact_objective"):
		nearest.call("interact_objective")
