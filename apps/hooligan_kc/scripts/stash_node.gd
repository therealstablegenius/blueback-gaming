extends StaticBody3D

@export var payout: int = 250
@export var respawn_seconds: float = 30.0
var available: bool = true

func is_available() -> bool:
	return available

func rob_stash() -> void:
	if not available or not HkGameState.is_active():
		return
	available = false
	hide()
	$CollisionShape3D.set_deferred("disabled", true)
	HkGameState.add_carried_cash(payout)
	await get_tree().create_timer(respawn_seconds).timeout
	if not is_inside_tree():
		return
	available = true
	show()
	$CollisionShape3D.set_deferred("disabled", false)
