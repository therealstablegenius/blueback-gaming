extends RefCounted

# Original authored metric-scale stylized adult cast, no scanned/external asset.
# Render-only: retain original capsule node and physics/camera/controller logic.
# A static neutral stance, not a skinned rig or a solved walking pose.
const SEGMENTS := 16
const RINGS := 8

static func _material(color: Color, roughness: float) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	material.metallic = 0.0
	return material

static func _mesh(root: Node3D, label: String, shape: Mesh, material: Material, pos: Vector3) -> MeshInstance3D:
	var item := MeshInstance3D.new()
	item.name = label
	item.mesh = shape
	item.material_override = material
	item.position = pos
	root.add_child(item)
	return item

static func _ellipsoid(root: Node3D, label: String, pos: Vector3, size: Vector3, material: Material) -> MeshInstance3D:
	var shape := SphereMesh.new()
	shape.radius = 0.5
	shape.height = 1.0
	shape.radial_segments = SEGMENTS
	shape.rings = RINGS
	var item := _mesh(root, label, shape, material, pos)
	item.scale = size
	return item

static func _segment(root: Node3D, label: String, lower: Vector3, upper: Vector3, lower_radius: float, upper_radius: float, material: Material) -> MeshInstance3D:
	var shape := CylinderMesh.new()
	shape.bottom_radius = lower_radius
	shape.top_radius = upper_radius
	shape.height = lower.distance_to(upper)
	shape.radial_segments = SEGMENTS
	shape.rings = 0
	var item := _mesh(root, label, shape, material, (lower + upper) * 0.5)
	item.quaternion = Quaternion(Vector3.UP, (upper - lower).normalized())
	return item

static func _shoe(root: Node3D, label: String, center_x: float, material: Material) -> void:
	var shape := BoxMesh.new()
	shape.size = Vector3(0.15, 0.09, 0.29)
	_mesh(root, label + "Sole", shape, material, Vector3(center_x, 0.045, -0.045))
	_ellipsoid(root, label + "Upper", Vector3(center_x, 0.11, -0.035), Vector3(0.152, 0.15, 0.28), material)

static func add_details(root: Node3D, skin: Color, style: int = 0) -> void:
	# All current callers supply one primitive capsule. Do not hide any later
	# approved models or add geometry twice if the setup is called repeatedly.
	if root.has_node("CastSilhouette"):
		return
	var legacy: MeshInstance3D
	for child in root.get_children():
		if child is MeshInstance3D and child.mesh is CapsuleMesh:
			legacy = child
			break
	if legacy == null or not legacy.material_override is StandardMaterial3D:
		return
	var shirt := legacy.material_override as StandardMaterial3D
	var skin_material := _material(skin, 0.78)
	var hair_material := _material(Color(0.035, 0.025, 0.022), 0.91)
	var pants_material := _material(shirt.albedo_color.lerp(Color(0.055, 0.064, 0.08), 0.67), 0.89)
	var shoe_material := _material(Color(0.075, 0.065, 0.063), 0.68)
	var cast := Node3D.new()
	cast.name = "CastSilhouette"
	root.add_child(cast)
	# Shared adult neutral proportions; preserve the existing root origin and
	# approximate height. Three clothing/skin sets and original hair silhouettes.
	var shoulder_width := [0.23, 0.25, 0.215][clampi(style, 0, 2)] as float
	_ellipsoid(cast, "Pelvis", Vector3(0, 0.86, 0), Vector3(0.43, 0.30, 0.28), pants_material)
	_ellipsoid(cast, "Torso", Vector3(0, 1.20, 0), Vector3(shoulder_width * 2.1, 0.62, 0.34), shirt)
	_segment(cast, "Neck", Vector3(0, 1.45, 0), Vector3(0, 1.65, 0), 0.085, 0.075, skin_material)
	_ellipsoid(cast, "Head", Vector3(0, 1.70, 0), Vector3(0.27, 0.34, 0.27), skin_material)
	var hair_height := [0.08, 0.13, 0.18][clampi(style, 0, 2)] as float
	_ellipsoid(cast, "Hair", Vector3(0, 1.83, 0.012), Vector3(0.28, hair_height, 0.28), hair_material)
	for side in [-1.0, 1.0]:
		var name_prefix := "Left" if side < 0 else "Right"
		var hip := Vector3(side * 0.115, 0.88, 0)
		var knee := Vector3(side * 0.13, 0.49, -0.015)
		var ankle := Vector3(side * 0.13, 0.105, 0.025)
		_segment(cast, name_prefix + "Thigh", knee - Vector3.UP * 0.025, hip + Vector3.UP * 0.035, 0.091, 0.115, pants_material)
		_segment(cast, name_prefix + "Shin", ankle - Vector3.UP * 0.015, knee + Vector3.UP * 0.025, 0.067, 0.099, pants_material)
		_shoe(cast, name_prefix, ankle.x, shoe_material)
		var shoulder := Vector3(side * (shoulder_width - 0.018), 1.40, 0)
		var elbow := Vector3(side * (shoulder_width + 0.043), 1.155, 0.008)
		var wrist := Vector3(side * (shoulder_width + 0.043), 0.93, -0.018)
		_segment(cast, name_prefix + "Sleeve", elbow - Vector3.UP * 0.015, shoulder + Vector3.UP * 0.03, 0.072, 0.093, shirt)
		_segment(cast, name_prefix + "Forearm", wrist - Vector3.UP * 0.02, elbow + Vector3.UP * 0.015, 0.045, 0.070, shirt)
		_ellipsoid(cast, name_prefix + "Hand", wrist - Vector3.UP * 0.035, Vector3(0.105, 0.16, 0.105), skin_material)
	# The original is retained but visually superseded; no geometry resources,
	# collisions or scene nodes outside this actor are removed or rewritten.
	legacy.hide()
