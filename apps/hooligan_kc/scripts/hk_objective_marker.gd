extends StaticBody3D

var marker_id: int = 0
var marker_name: String = "OBJECTIVE"
var tint: Color = Color(0.8, 0.7, 0.3)
var marker_light: OmniLight3D
var sign: Label3D

func _ready() -> void:
	collision_layer = 8
	collision_mask = 0
	var collider := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(1.8, 1.5, 1.8)
	collider.shape = shape
	collider.position.y = 0.6
	add_child(collider)
	var item := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = 0.75
	mesh.bottom_radius = 1.0
	mesh.height = 0.25
	item.mesh = mesh
	item.position.y = 0.15
	var mat := StandardMaterial3D.new()
	mat.albedo_color = tint
	mat.emission_enabled = true
	mat.emission = tint
	mat.emission_energy_multiplier = 0.9
	item.material_override = mat
	add_child(item)
	sign = Label3D.new()
	sign.text = marker_name + " / E"
	sign.position.y = 1.9
	sign.font_size = 34
	sign.pixel_size = 0.011
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	add_child(sign)
	marker_light = OmniLight3D.new()
	marker_light.position.y = 1.2
	marker_light.light_color = tint
	marker_light.omni_range = 6.0
	marker_light.light_energy = 0.3
	add_child(marker_light)

func is_available() -> bool:
	return HkGameState.objective_mode == "memory" or not HkGameState.completed_markers.has(marker_id)

func interact_objective() -> void:
	var player := get_tree().get_first_node_in_group("hk_player") as Node3D
	if player == null or absf(player.global_position.y - global_position.y) > 1.3:
		return
	var squad_ready := true
	if HkGameState.objective_mode == "rally":
		for member in get_tree().get_nodes_in_group("hk_squad"):
			var buddy := member as Node3D
			if buddy == null or global_position.distance_to(buddy.global_position) > 5.3:
				squad_ready = false
	if HkGameState.activate_marker(marker_id, squad_ready):
		if HkGameState.objective_mode != "memory":
			sign.text = marker_name + " ✓"
			marker_light.light_energy = 2.0 if HkGameState.objective_mode == "power" else 0.75
