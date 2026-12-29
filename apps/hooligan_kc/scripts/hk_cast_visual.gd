extends RefCounted

# Distinct, stylized Black adult character proxies. These are not final models.
static func _piece(root: Node3D, position: Vector3, radius: float, height: float, color: Color) -> void:
	var item := MeshInstance3D.new()
	var shape := SphereMesh.new()
	shape.radius = radius
	shape.height = height
	item.mesh = shape
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = 0.82
	item.material_override = material
	item.position = position
	root.add_child(item)

static func add_details(root: Node3D, skin: Color, style: int = 0) -> void:
	_piece(root, Vector3(0, 1.72, 0), 0.23, 0.45, skin)
	_piece(root, Vector3(-0.39, 0.98, 0), 0.10, 0.20, skin)
	_piece(root, Vector3(0.39, 0.98, 0), 0.10, 0.20, skin)
	# Individual hairstyles; use original rigged assets for final production.
	var hair := Color(0.035, 0.025, 0.022)
	var height := 0.12 if style == 0 else (0.23 if style == 1 else 0.30)
	_piece(root, Vector3(0, 1.91, 0.015), 0.22, height, hair)
