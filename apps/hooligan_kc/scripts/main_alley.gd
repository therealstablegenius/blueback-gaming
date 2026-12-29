extends Node3D

const PLAYER := preload("res://scenes/player_hooligan.tscn")
const CRATE := preload("res://scenes/stash_node.tscn")
const BANK := preload("res://scenes/parent_stash_zone.tscn")
const PATROL := preload("res://scenes/dealer_patrol.tscn")
const FOLLOWER := preload("res://scripts/squad_follower.gd")
const DEBUG_KIT := preload("res://addons/dev_kit/hk_debug.gd")

var player: Node3D
var hud: Label
var overlay: ColorRect
var heading: Label
var detail: Label
var launch: Button

func _ready() -> void:
	HkGameState.reset_run()
	_make_environment()
	_spawn_crew()
	_spawn_objects()
	var debug := Node.new()
	debug.set_script(DEBUG_KIT)
	add_child(debug)
	_make_ui()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _material(color: Color, emission: bool = false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.87
	if emission:
		m.emission_enabled = true
		m.emission = color * 0.65
	return m

func _box(pos: Vector3, size: Vector3, color: Color, solid: bool = true) -> Node3D:
	var root: Node3D
	if solid:
		var body := StaticBody3D.new()
		body.collision_layer = 1
		body.collision_mask = 0
		var collider := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = size
		collider.shape = shape
		body.add_child(collider)
		root = body
	else:
		root = Node3D.new()
	root.position = pos
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh.mesh = box
	mesh.material_override = _material(color)
	root.add_child(mesh)
	add_child(root)
	return root

func _make_environment() -> void:
	var world := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.025, 0.035, 0.06)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.37, 0.45, 0.65)
	env.ambient_light_energy = 0.8
	world.environment = env
	add_child(world)
	var moon := DirectionalLight3D.new()
	moon.rotation_degrees = Vector3(-54, -28, 0)
	moon.light_color = Color(0.62, 0.72, 1)
	moon.light_energy = 0.6
	moon.shadow_enabled = true
	add_child(moon)
	_box(Vector3(0, -0.5, 0), Vector3(66, 1, 60), Color(0.09, 0.11, 0.15))
	# Boundary walls and original industrial architecture, not georeferenced KC.
	for x in [-33.0, 33.0]:
		_box(Vector3(x, 2.0, 0), Vector3(1, 4, 60), Color(0.20, 0.18, 0.20))
	for z in [-30.0, 30.0]:
		_box(Vector3(0, 2.0, z), Vector3(66, 4, 1), Color(0.20, 0.18, 0.20))
	var brick := Color(0.31, 0.16, 0.13)
	for z in [-18.0, 1.0, 20.0]:
		for x in [-22.0, 22.0]:
			_box(Vector3(x, 5.0, z), Vector3(8, 10, 13), brick)
			for band in [2.0, 5.0, 8.0]:
				_box(Vector3(x, band, z), Vector3(8.2, 0.13, 13.2), Color(0.18, 0.13, 0.12), false)
			var facade_x: float = x - 4.1 if x > 0 else x + 4.1
			for w in [-4.0, 0.0, 4.0]:
				var window := _box(Vector3(facade_x, 4.5, z + w), Vector3(0.08, 2, 1.5), Color(0.16, 0.22, 0.30), false)
				var mesh := window.get_child(0) as MeshInstance3D
				mesh.material_override = _material(Color(0.18, 0.32, 0.47), true)
	for z in [-20.0, 0.0, 20.0]:
		_add_lamp(Vector3(-13, 0, z))
		_add_lamp(Vector3(13, 0, z))
	for pos in [Vector3(-8,0,-12),Vector3(8,0,12),Vector3(0,0,-4)]:
		_box(pos + Vector3.UP, Vector3(4.5, 2, 3), Color(0.17, 0.20, 0.23))
	for z in range(-25, 26, 5):
		_box(Vector3(0,0.015,z), Vector3(0.14,0.025,2), Color(0.59, 0.44, 0.22), false)
	_sign("WEST YARD  /  FICTIONAL KC", Vector3(0, 5, -28.5), Color(0.90, 0.65, 0.36))
	_sign("HOME", Vector3(0, 4, 28), Color(0.2, 0.9, 0.55))

func _sign(value: String, pos: Vector3, tint: Color) -> void:
	var label := Label3D.new()
	label.position = pos
	label.text = value
	label.modulate = tint
	label.pixel_size = 0.019
	label.font_size = 60
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	add_child(label)

func _add_lamp(pos: Vector3) -> void:
	_box(pos + Vector3(0, 2.8, 0), Vector3(0.15, 5.6, 0.15), Color(0.12, 0.12, 0.13))
	var lamp := OmniLight3D.new()
	lamp.position = pos + Vector3(0, 5.3, 0)
	lamp.light_color = Color(1, 0.56, 0.26)
	lamp.light_energy = 2.3
	lamp.omni_range = 16.0
	add_child(lamp)

func _spawn_crew() -> void:
	player = PLAYER.instantiate() as Node3D
	player.position = Vector3(0, 0.1, 22)
	add_child(player)
	_follower("Reece", Color(0.29, 0.37, 0.58), Vector3(-2.1, 0, 2.7))
	_follower("Ellis", Color(0.35, 0.55, 0.31), Vector3(2.1, 0, 2.7))

func _follower(nickname: String, color: Color, offset: Vector3) -> void:
	var body := CharacterBody3D.new()
	body.name = nickname
	body.collision_layer = 16
	body.collision_mask = 1
	body.set_script(FOLLOWER)
	body.set("target", player)
	body.set("offset", offset)
	body.position = player.position + offset
	var collider := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.38
	capsule.height = 1.65
	collider.position.y = 0.825
	collider.shape = capsule
	body.add_child(collider)
	var mesh := MeshInstance3D.new()
	var capsule_mesh := CapsuleMesh.new()
	capsule_mesh.radius = 0.35
	capsule_mesh.height = 1.5
	mesh.mesh = capsule_mesh
	mesh.position.y = 0.85
	mesh.material_override = _material(color)
	body.add_child(mesh)
	var nameplate := Label3D.new()
	nameplate.text = nickname.to_upper()
	nameplate.position.y = 2.05
	nameplate.font_size = 30
	nameplate.pixel_size = 0.008
	nameplate.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	body.add_child(nameplate)
	add_child(body)

func _spawn_objects() -> void:
	for pos in [Vector3(-11,0,-7), Vector3(11,0,-13), Vector3(0,0,-22)]:
		var crate := CRATE.instantiate() as Node3D
		crate.position = pos
		add_child(crate)
	var bank := BANK.instantiate() as Node3D
	bank.position = Vector3(0,0,25.5)
	add_child(bank)
	for pos in [Vector3(-7,0.05,-18), Vector3(8,0.05,-21)]:
		var patrol := PATROL.instantiate() as Node3D
		patrol.position = pos
		patrol.set("patrol_offset", Vector3(3 if pos.x < 0 else -3,0,6))
		add_child(patrol)

func _make_ui() -> void:
	var canvas := CanvasLayer.new()
	add_child(canvas)
	var ui := Control.new()
	ui.mouse_filter = Control.MOUSE_FILTER_IGNORE
	canvas.add_child(ui)
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud = Label.new()
	hud.position = Vector2(20, 16)
	hud.add_theme_font_size_override("font_size", 20)
	hud.add_theme_color_override("font_shadow_color", Color.BLACK)
	hud.add_theme_constant_override("shadow_offset_x", 2)
	hud.add_theme_constant_override("shadow_offset_y", 2)
	ui.add_child(hud)
	overlay = ColorRect.new()
	overlay.color = Color(0.025, 0.035, 0.055, 0.94)
	overlay.mouse_filter = Control.MOUSE_FILTER_STOP
	ui.add_child(overlay)
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var center := CenterContainer.new()
	overlay.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var column := VBoxContainer.new()
	column.custom_minimum_size = Vector2(500, 0)
	column.add_theme_constant_override("separation", 18)
	center.add_child(column)
	heading = Label.new()
	heading.text = "HOOLIGAN KC"
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.add_theme_font_size_override("font_size", 53)
	heading.modulate = Color(0.96, 0.75, 0.49)
	column.add_child(heading)
	detail = Label.new()
	detail.text = "18+ CONTENT NOTICE\nFictional crime, threat, arrest and non-graphic loss.\nThree adults. One night. Get home with both friends.\n\nWASD move • Mouse camera • Shift sprint • Alt dash\nSpace jump • E interact • Escape releases mouse"
	detail.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	detail.add_theme_font_size_override("font_size", 19)
	column.add_child(detail)
	launch = Button.new()
	launch.text = "I AM 18+ / BEGIN NIGHT"
	launch.custom_minimum_size = Vector2(0, 56)
	launch.pressed.connect(_launch_pressed)
	column.add_child(launch)

func _launch_pressed() -> void:
	if HkGameState.phase == "complete":
		HkGameState.retry()
		return
	overlay.hide()
	HkGameState.start_run()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _process(_delta: float) -> void:
	if hud == null:
		return
	hud.text = "HOOLIGAN KC   |   DARIUS · REECE · ELLIS\nCARRIED $%d   HOME $%d   RUN $%d/500\nHEAT %d%%   FAMILY %d%%   STAMINA %d%%   CURFEW %ds\n%s" % [
		HkGameState.carried_cash, HkGameState.hidden_cash, HkGameState.banked_this_run,
		int(HkGameState.heat), int(HkGameState.family_suspicion), int(HkGameState.stamina),
		int(HkGameState.time_left), HkGameState.notices]
	if HkGameState.phase == "complete" and not overlay.visible:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		heading.text = "HOME. FOR NOW."
		detail.text = "Run complete. The crew returned.\n$%d added to the home total.\nBanked money persists for this session." % HkGameState.banked_this_run
		launch.text = "BEGIN ANOTHER NIGHT"
		overlay.show()

func _unhandled_input(event: InputEvent) -> void:
	if not HkGameState.is_active():
		return
	if event.is_action_pressed("ui_cancel"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
