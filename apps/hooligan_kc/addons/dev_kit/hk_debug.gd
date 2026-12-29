extends Node

func _unhandled_input(event: InputEvent) -> void:
	if not OS.is_debug_build() or not HkGameState.is_active():
		return
	if event.is_action_pressed("debug_heat_up"):
		HkGameState.add_heat(25.0)
	elif event.is_action_pressed("debug_capture_dungeon"):
		HkGameState.trigger_capture("dealer")
	elif event.is_action_pressed("debug_capture_jail"):
		HkGameState.trigger_capture("police")
