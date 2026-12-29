extends Node

# QA-only read-only instrumentation. The workflow installs this in temporary
# exported copies of the original game; it is NOT a production autoload.
var timer := 0.0
func _process(delta: float) -> void:
	if not OS.has_feature("web"):
		return
	timer += delta
	if timer < 0.10:
		return
	timer = 0.0
	var scene := get_tree().current_scene
	if scene == null:
		return
	var player := scene.get("player") as Node3D
	var launch := scene.get("launch") as Control
	if player == null or launch == null:
		return
	var rect := launch.get_global_rect()
	var size := launch.get_viewport_rect().size
	var pos := player.global_position
	var snapshot := {"phase": HkGameState.phase, "pos": [pos.x, pos.y, pos.z],
		"button": [rect.position.x, rect.position.y, rect.size.x, rect.size.y],
		"viewport": [size.x, size.y], "visible": launch.is_visible_in_tree()}
	JavaScriptBridge.eval("window.__hkTestSnapshot = " + JSON.stringify(snapshot), true)
