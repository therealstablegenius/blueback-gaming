extends Node

# Run unchanged against the pinned parent with -- parent and against the
# candidate without that flag. Instantiates every actual campaign scene.
const SCENE := preload("res://scenes/main_alley.tscn")
const CAST := preload("res://scripts/hk_cast_visual.gd")
var failures := 0
var checks := 0
var parent := false
var rows: Array[Dictionary] = []
var gameplay: Array[Dictionary] = []
var mesh_dir := ""

func _check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures += 1
		printerr("FAIL: " + label)

func _mesh_nodes(root: Node3D) -> Array[MeshInstance3D]:
	var result: Array[MeshInstance3D] = []
	for child in root.get_children():
		if child is MeshInstance3D and child.is_visible_in_tree():
			result.append(child)
		if child is Node3D:
			result.append_array(_mesh_nodes(child))
	return result

func _bounds(root: Node3D, item: MeshInstance3D) -> AABB:
	return (root.global_transform.affine_inverse() * item.global_transform) * item.mesh.get_aabb()

func _triangles(mesh: Mesh) -> int:
	var count := 0
	for i in range(mesh.get_surface_count()):
		var arrays := mesh.surface_get_arrays(i)
		if arrays[Mesh.ARRAY_INDEX] != null:
			count += arrays[Mesh.ARRAY_INDEX].size() / 3
		else:
			count += arrays[Mesh.ARRAY_VERTEX].size() / 3
	return count

# Optional geometry-only illustration from actual Godot procedural buffers.
func _export_geometry(root: Node3D, items: Array[MeshInstance3D], name_: String) -> void:
	var pieces: Array[Dictionary] = []
	for item in items:
		var local := root.global_transform.affine_inverse() * item.global_transform
		var color: Color = item.material_override.albedo_color
		for surface in range(item.mesh.get_surface_count()):
			var arrays := item.mesh.surface_get_arrays(surface)
			var positions: Array = []
			for vertex in arrays[Mesh.ARRAY_VERTEX]:
				var p: Vector3 = local * vertex
				positions.append([p.x, p.y, p.z])
			var indices: Array = []
			if arrays[Mesh.ARRAY_INDEX] != null:
				for i in arrays[Mesh.ARRAY_INDEX]:
					indices.append(i)
			else:
				for i in range(positions.size()):
					indices.append(i)
			pieces.append({"vertices": positions, "indices": indices, "color": [color.r, color.g, color.b]})
	var file := FileAccess.open(mesh_dir.path_join(name_ + ".json"), FileAccess.WRITE)
	_check(file != null, "write local illustration geometry " + name_)
	if file != null:
		file.store_string(JSON.stringify(pieces))

func _actor(root: Node3D, chapter: int, name_: String) -> void:
	var items := _mesh_nodes(root)
	_check(items.size() > 0, name_ + " has visible geometry")
	if items.is_empty():
		return
	var bounds := _bounds(root, items[0])
	var triangles := 0
	for item in items:
		bounds = bounds.merge(_bounds(root, item))
		triangles += _triangles(item.mesh)
	_check(triangles > 0, "actual indexed geometry available " + name_)
	var row := {"chapter": chapter + 1, "actor": name_, "visible_meshes": items.size(), "triangles": triangles,
		"min_y": bounds.position.y, "height": bounds.size.y, "width": bounds.size.x, "depth": bounds.size.z}
	rows.append(row)
	if chapter == 0 and name_ in ["Darius", "Reece", "Ellis"] and not mesh_dir.is_empty():
		_export_geometry(root, items, name_)
	if parent:
		_check(bounds.position.y > 0.05, "legacy nominal ground gap reproduced " + name_)
		_check(not root.has_node("CastSilhouette"), "parent untouched " + name_)
		return
	_check(absf(bounds.position.y) < 0.00001, "both soles at nominal root floor " + name_)
	_check(bounds.size.y >= 1.84 and bounds.size.y <= 1.95, "authored adult height " + name_)
	_check(bounds.size.x <= 0.78 and bounds.size.z <= 0.46, "authored visual envelope " + name_)
	_check(triangles < 4000, "single shared geometry budget " + name_)
	var cast := root.get_node_or_null("CastSilhouette") as Node3D
	_check(cast != null, "cast root exists " + name_)
	if cast == null:
		return
	for side in ["Left", "Right"]:
		var previous: MeshInstance3D
		for part in ["Thigh", "Shin", "Upper", "Sole"]:
			var node := cast.get_node_or_null(side + part) as MeshInstance3D
			_check(node != null, side + part + " " + name_)
			if node != null and previous != null:
				_check(_bounds(root, previous).intersects(_bounds(root, node)), "continuous nominal leg AABB " + side + part + " " + name_)
			previous = node
		previous = null
		for part in ["Sleeve", "Forearm", "Hand"]:
			var node := cast.get_node_or_null(side + part) as MeshInstance3D
			_check(node != null, side + part + " " + name_)
			if node != null and previous != null:
				_check(_bounds(root, previous).intersects(_bounds(root, node)), "continuous nominal arm AABB " + side + part + " " + name_)
			previous = node
		var shoe := cast.get_node(side + "Sole") as MeshInstance3D
		_check(absf(_bounds(root, shoe).position.y) < 0.00001, "individual sole contact " + side + " " + name_)
		_check(_bounds(root, cast.get_node(side + "Sleeve")).intersects(_bounds(root, cast.get_node("Torso"))), "nominal shoulder overlap " + side + " " + name_)
		_check(_bounds(root, cast.get_node(side + "Thigh")).intersects(_bounds(root, cast.get_node("Pelvis"))), "nominal hip overlap " + side + " " + name_)
	_check(_bounds(root, cast.get_node("Neck")).intersects(_bounds(root, cast.get_node("Head"))), "nominal neck-head overlap " + name_)
	_check(_bounds(root, cast.get_node("Neck")).intersects(_bounds(root, cast.get_node("Torso"))), "nominal neck-torso overlap " + name_)
	_check(_bounds(root, cast.get_node("Hair")).intersects(_bounds(root, cast.get_node("Head"))), "nominal hair contact " + name_)
	var count := cast.get_child_count()
	CAST.add_details(root, Color.WHITE, 2)
	_check(cast.get_child_count() == count and _mesh_nodes(root).size() == items.size(), "idempotent setup " + name_)
	for child in root.get_children():
		if child is MeshInstance3D and child.mesh is CapsuleMesh:
			_check(not child.visible, "old capsule retained but hidden " + name_)

func _ready() -> void:
	parent = "--parent" in OS.get_cmdline_user_args()
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--mesh-dir="):
			mesh_dir = arg.trim_prefix("--mesh-dir=")
	call_deferred("_run")

func _run() -> void:
	for chapter in range(13):
		HkGameState.level_index = chapter
		var scene := SCENE.instantiate()
		add_child(scene)
		await get_tree().physics_frame
		_check(HkGameState.level_index == chapter and HkGameState.phase == "menu", "actual chapter boots")
		var player: CharacterBody3D = scene.player
		_actor(player.get_node("Visual"), chapter, "Darius")
		var pshape: CapsuleShape3D = player.get_node("CollisionShape3D").shape
		_check(is_equal_approx(pshape.height, 1.75) and is_equal_approx(pshape.radius, 0.42), "original player collision")
		for child in scene.get_children():
			if child is CharacterBody3D and child != player:
				var shape: CapsuleShape3D
				for component in child.get_children():
					if component is CollisionShape3D:
						shape = component.shape
						break
				if child.is_in_group("hk_squad"):
					_actor(child, chapter, child.name)
					_check(shape != null and is_equal_approx(shape.height, 1.65) and is_equal_approx(shape.radius, 0.38), "original follower collision")
				else:
					_actor(child, chapter, "Patrol")
					_check(shape != null and is_equal_approx(shape.height, 1.85) and is_equal_approx(shape.radius, 0.45), "original patrol collision")
			elif child.name in ["Denise", "Malcolm", "AuntNia"]:
				_actor(child, chapter, child.name)
		# Actual CharacterBody physics and Input action path, not a direct
		# position assignment. Only a short free-space movement at spawn.
		scene._launch_pressed()
		for step in range(8):
			await get_tree().physics_frame
		var start := player.global_position
		Input.action_press("move_forward")
		for step in range(20):
			await get_tree().physics_frame
		Input.action_release("move_forward")
		var travel := player.global_position - start
		var distance := Vector2(travel.x, travel.z).length()
		gameplay.append({"chapter": chapter + 1, "distance": distance, "phase": HkGameState.phase})
		_check(distance > 0.5 and HkGameState.phase == "run", "actual short player movement " + str(chapter + 1))
		scene.free()
		await get_tree().physics_frame
	print("CAST_METRICS " + JSON.stringify({"parent": parent, "checks": checks, "failures": failures, "actors": rows, "movement": gameplay}))
	get_tree().quit(0 if failures == 0 else 1)
