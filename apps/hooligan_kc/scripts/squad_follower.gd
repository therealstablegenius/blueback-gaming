extends CharacterBody3D

var target: Node3D
var offset: Vector3 = Vector3(2, 0, 3)

func _physics_process(delta: float) -> void:
	if not HkGameState.is_active() or not is_instance_valid(target):
		velocity = Vector3.ZERO
		return
	var difference := target.global_position + offset - global_position
	difference.y = 0.0
	var desired := difference.normalized() * minf(12.0, difference.length() * 2.2)
	velocity.x = move_toward(velocity.x, desired.x, delta * 45.0)
	velocity.z = move_toward(velocity.z, desired.z, delta * 45.0)
	velocity.y = velocity.y - delta * 24.0 if not is_on_floor() else -0.1
	move_and_slide()
