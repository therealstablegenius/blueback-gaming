extends Node3D

const PLAYER := preload("res://scenes/player_hooligan.tscn")
const CRATE := preload("res://scenes/stash_node.tscn")
const BANK := preload("res://scenes/parent_stash_zone.tscn")
const PATROL := preload("res://scenes/dealer_patrol.tscn")
const FOLLOWER := preload("res://scripts/squad_follower.gd")
const DEBUG_KIT := preload("res://addons/dev_kit/hk_debug.gd")
const MARKER := preload("res://scripts/hk_objective_marker.gd")
const CAST_VISUAL := preload("res://scripts/hk_cast_visual.gd")

var player: Node3D
var hud: Label
var overlay: ColorRect
var heading: Label
var detail: Label
var launch: Button

func _ready() -> void:
	HkGameState.reset_run()
	if HkGameState.level_index == 0:
		_make_environment()
	else:
		_make_campaign_environment()
	_spawn_crew()
	if HkGameState.level_index == 0:
		_spawn_objects()
	else:
		_spawn_campaign_objects()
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
	CAST_VISUAL.add_details(player.get_node("Visual") as Node3D, Color(0.36,0.20,0.13), 0)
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
	nameplate.position.y = 2.25
	nameplate.font_size = 30
	nameplate.pixel_size = 0.008
	nameplate.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	body.add_child(nameplate)
	CAST_VISUAL.add_details(body, Color(0.48,0.29,0.18) if nickname == "Reece" else Color(0.24,0.13,0.09), 1 if nickname == "Reece" else 2)
	add_child(body)
	body.add_to_group("hk_squad")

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
		_style_patrol(patrol, 0 if pos.x < 0 else 1)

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
	heading.text = "HOOLIGAN KC" if HkGameState.level_index == 0 else String(HkGameState.current_level()["title"]).to_upper()
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.add_theme_font_size_override("font_size", 53)
	heading.modulate = Color(0.96, 0.75, 0.49)
	column.add_child(heading)
	detail = Label.new()
	detail.text = "LEVEL %02d / %02d\n%s\n\n18+ fictional crime, threat and non-graphic loss.\nWASD move • Mouse camera • Shift sprint • Alt dash\nSpace jump • E interact • Escape releases mouse" % [HkGameState.level_index + 1, HkGameState.level_count(), HkGameState.current_level()["brief"]]
	detail.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	detail.add_theme_font_size_override("font_size", 19)
	column.add_child(detail)
	launch = Button.new()
	launch.text = "I AM 18+ / BEGIN NIGHT" if HkGameState.level_index == 0 else "BEGIN LEVEL"
	launch.custom_minimum_size = Vector2(0, 56)
	launch.pressed.connect(_launch_pressed)
	column.add_child(launch)

func _launch_pressed() -> void:
	if HkGameState.phase == "complete":
		HkGameState.advance_level()
		return
	if HkGameState.phase == "failed":
		HkGameState.retry()
		return
	overlay.hide()
	HkGameState.start_run()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _process(_delta: float) -> void:
	if hud == null:
		return
	hud.text = "HOOLIGAN KC  |  LEVEL %02d/%02d  ·  %s\nPROGRESS %d/%d   CARRIED $%d   HOME $%d\nHEAT %d%%   FAMILY %d%%   STAMINA %d%%   TIME %ds\n%s" % [
		HkGameState.level_index + 1, HkGameState.level_count(), HkGameState.current_level()["title"],
		HkGameState.objective_progress, HkGameState.objective_goal, HkGameState.carried_cash, HkGameState.hidden_cash,
		int(HkGameState.heat), int(HkGameState.family_suspicion), int(HkGameState.stamina),
		int(HkGameState.time_left), HkGameState.notices]
	if HkGameState.phase in ["complete", "failed"] and not overlay.visible:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		var complete := HkGameState.phase == "complete"
		heading.text = "LEVEL COMPLETE" if complete else "NIGHT INTERRUPTED"
		if complete and HkGameState.level_index == HkGameState.level_count() - 1:
			heading.text = "THE END"
		detail.text = HkGameState.level_result
		launch.text = ("NEW CAMPAIGN" if HkGameState.level_index == HkGameState.level_count() - 1 else "NEXT LEVEL") if complete else "RETRY LEVEL"
		overlay.show()

func _unhandled_input(event: InputEvent) -> void:
	if not HkGameState.is_active():
		return
	if event.is_action_pressed("ui_cancel"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _style_patrol(patrol: Node3D, index: int) -> void:
	CAST_VISUAL.add_details(patrol, Color(0.29,0.16,0.11) if index == 0 else Color(0.44,0.25,0.17), index)
	var label := patrol.get_node_or_null("Label") as Label3D
	if label != null:
		label.text = "MARLON" if index == 0 else "SILAS"
		label.position.y = 2.4

func _glow_box(pos: Vector3, size: Vector3, color: Color) -> void:
	var node := _box(pos, size, color, false)
	var mesh := node.get_child(0) as MeshInstance3D
	mesh.material_override = _material(color, true)

func _colored_light(pos: Vector3, color: Color, energy: float = 2.0, radius: float = 20.0) -> void:
	var light := OmniLight3D.new()
	light.position = pos
	light.light_color = color
	light.light_energy = energy
	light.omni_range = radius
	add_child(light)

func _make_campaign_environment() -> void:
	var profile := HkGameState.current_level()
	var layout := int(profile["layout"])
	var sky: Color = profile["sky"]
	var accent: Color = profile["accent"]
	var world := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = sky.lerp(accent, 0.3)
	environment.ambient_light_energy = 0.77 if layout != 4 else 0.22
	world.environment = environment
	add_child(world)
	var moon := DirectionalLight3D.new()
	moon.rotation_degrees = Vector3(-48, -29, 0)
	moon.light_color = accent.lerp(Color.WHITE, 0.46)
	moon.light_energy = 0.43 if layout != 4 else 0.06
	moon.shadow_enabled = true
	add_child(moon)
	_box(Vector3(0,-0.5,0), Vector3(66,1,60), sky.lerp(Color(0.15,0.16,0.20),0.7))
	for x in [-33.0,33.0]:
		_box(Vector3(x,1.8,0), Vector3(1,3.6,60), sky.lerp(Color(0.17,0.18,0.22),0.6))
	for z in [-30.0,30.0]:
		_box(Vector3(0,1.8,z), Vector3(66,3.6,1), sky.lerp(Color(0.17,0.18,0.22),0.6))
	_sign(String(profile["title"]).to_upper(), Vector3(0,5.5,-28), accent)
	match layout:
		1: # Skyline platforms with silhouetted towers beyond the playable boundary.
			for i in range(12):
				var x := float(i - 6) * 6.8
				var height := 9.0 + float((i * 7) % 15)
				_box(Vector3(x,height/2.0,-33),Vector3(5,height,4),sky.lerp(Color.BLACK,0.15),false)
				for row in range(2, int(height), 3):
					_glow_box(Vector3(x,float(row),-30.9),Vector3(2.0,0.5,0.08),accent * 0.6)
			_elevated_route(profile,accent)
		2: # Warm family interior: furniture and three original adult conversation partners.
			for x in [-19.0,19.0]:
				_box(Vector3(x,3,0),Vector3(2,6,38),Color(0.34,0.2,0.11))
			_box(Vector3(0,0.65,4),Vector3(6,1.3,3),Color(0.24,0.12,0.07))
			_glow_box(Vector3(0,5,0),Vector3(7,0.1,2),accent)
			_colored_light(Vector3(0,5,0),accent,3.0,28)
			_dialogue_cast()
		3: # Retro-future light sculptures in an original arcade district.
			for i in range(10):
				var x := -19.0 if i % 2 == 0 else 19.0
				var z := 20.0 - floorf(float(i)/2.0)*10.0
				_box(Vector3(x,4,z),Vector3(4,8,4),Color(0.12,0.08,0.23))
				_glow_box(Vector3(x,5,z),Vector3(4.2,1.2,4.2),accent if i%2==0 else Color(1,0.18,0.66))
				_colored_light(Vector3(x,5,z),accent,2.0,16)
		4: # Blackout: isolated landmarks, dark corridors and beacon activation lights.
			for z in [-17.0,0.0,17.0]:
				_box(Vector3(-22,4,z),Vector3(8,8,10),Color(0.10,0.10,0.16))
				_box(Vector3(22,4,z),Vector3(8,8,10),Color(0.10,0.10,0.16))
			_glow_box(Vector3(0,0.03,20),Vector3(5,0.05,1),accent * 0.3)
		5: # Timed underpass course, sweeping abstract arch silhouettes.
			for z in [-22.0,-10.0,2.0,14.0]:
				for x in [-17.0,17.0]:
					_box(Vector3(x,3.5,z),Vector3(2,7,2),Color(0.21,0.24,0.3))
				_box(Vector3(0,7.4,z),Vector3(36,0.8,2),Color(0.25,0.28,0.34))
				_glow_box(Vector3(0,6.8,z),Vector3(6,0.12,0.2),accent)
		6: # Monumental memory gallery: four symbolic colored exhibits.
			for i in range(4):
				var x := -22.0 if i%2==0 else 22.0
				var z := 5.0 if i<2 else -10.0
				_box(Vector3(x,3,z),Vector3(4,6,4),Color(0.2,0.21,0.22))
				_glow_box(Vector3(x,6.4,z),Vector3(4,0.4,4),accent)
		7: # Wide depot designed for squad regrouping, no tactical real-world map.
			for x in [-19.0,19.0]:
				_box(Vector3(x,2.6,-4),Vector3(4,5.2,35),Color(0.22,0.3,0.31))
				for z in [-17.0,0.0,17.0]:
					_glow_box(Vector3(x,3,z),Vector3(4.2,0.2,4.2),accent)
		8: # Open arena, abstract industrial pillars and red light.
			for p in [Vector3(-13,1.4,10),Vector3(13,1.4,10),Vector3(-13,1.4,-12),Vector3(13,1.4,-12)]:
				_box(p,Vector3(6,2.8,5),Color(0.22,0.13,0.18))
			for x in [-22.0,22.0]:
				_colored_light(Vector3(x,6,-10),accent,3.2,35)
		9: # Reflective choice courtyard; three symbolic sculptures.
			for x in [-12.0,0.0,12.0]:
				_box(Vector3(x,3,-23),Vector3(4,6,1.5),Color(0.29,0.24,0.35))
				_glow_box(Vector3(x,6.4,-23),Vector3(4.5,0.3,1.7),accent)
			_colored_light(Vector3(0,7,-7),accent,2.7,35)
		10: # Stylized floodlit riverwalk: elevated stations and luminous water strips.
			for x in [-22.0,22.0]:
				_glow_box(Vector3(x,0.015,0),Vector3(11,0.03,55),Color(0.035,0.24,0.5))
				_colored_light(Vector3(x,4,0),accent,1.8,35)
			_elevated_route(profile,accent)
		11: # The Foundry: abstract columns and atmospheric silhouettes, no functional machinery.
			for i in range(7):
				var z := -24.0 + i*8.0
				_box(Vector3(-22,4,z),Vector3(3,8,3),Color(0.19,0.12,0.18))
				_box(Vector3(22,4,z),Vector3(3,8,3),Color(0.19,0.12,0.18))
				_glow_box(Vector3(0,6,z),Vector3(30,0.14,0.14),accent)
		12: # Dawn finale: three broad gateways and an amber skyline.
			for x in [-12.0,0.0,12.0]:
				_box(Vector3(x-2.6,3,-25),Vector3(0.8,6,0.8),Color(0.31,0.23,0.17))
				_box(Vector3(x+2.6,3,-25),Vector3(0.8,6,0.8),Color(0.31,0.23,0.17))
				_glow_box(Vector3(x,6.4,-25),Vector3(6.2,0.3,0.8),accent)
			_colored_light(Vector3(0,9,-18),accent,4.0,40)
	# Shared fill lights, except during the intentional blackout.
	if layout != 4:
		_colored_light(Vector3(-12,6,12),accent,1.8,25)
		_colored_light(Vector3(12,6,-12),accent,1.8,25)

func _elevated_route(profile: Dictionary, accent: Color) -> void:
	for point in profile["points"]:
		var p: Vector3 = point
		_box(Vector3(p.x,p.y/2,p.z),Vector3(4.8,p.y,5.0),Color(0.23,0.25,0.30))
		for n in range(1,ceili(p.y)+1):
			var height := minf(float(n)*0.8,p.y)
			_box(Vector3(p.x+3.2,height/2,p.z+float(n)*1.4),Vector3(2.0,height,1.6),Color(0.19,0.20,0.24))
		_glow_box(Vector3(p.x,p.y+0.04,p.z),Vector3(4.5,0.05,0.16),accent)

func _dialogue_cast() -> void:
	var names := ["Denise", "Malcolm", "Aunt Nia"]
	var colors := [Color(0.40,0.24,0.15),Color(0.25,0.13,0.09),Color(0.51,0.32,0.21)]
	var clothes := [Color(0.54,0.30,0.32),Color(0.19,0.27,0.37),Color(0.5,0.45,0.24)]
	var points: Array = HkGameState.current_level()["points"]
	for i in range(names.size()):
		var actor := Node3D.new()
		actor.name = names[i].replace(" ","")
		actor.position = points[i] + Vector3(2.1,0,0)
		var torso := MeshInstance3D.new()
		var mesh := CapsuleMesh.new()
		mesh.radius = 0.37
		mesh.height = 1.48
		torso.mesh = mesh
		torso.position.y = 0.84
		torso.material_override = _material(clothes[i])
		actor.add_child(torso)
		CAST_VISUAL.add_details(actor,colors[i],i)
		add_child(actor)

func _spawn_campaign_objects() -> void:
	var profile := HkGameState.current_level()
	var points: Array = profile["points"]
	var labels: Array = profile["labels"]
	for i in range(points.size()):
		var marker := StaticBody3D.new()
		marker.set_script(MARKER)
		marker.set("marker_id",i)
		marker.set("marker_name",String(labels[i]))
		marker.set("tint",profile["accent"])
		marker.position = points[i]
		add_child(marker)
	var count := int(profile["patrols"])
	for i in range(count):
		var patrol := PATROL.instantiate() as Node3D
		patrol.position = Vector3(-12.0 if i==0 else 12.0,0.05,-20)
		patrol.set("patrol_offset",Vector3(4 if i==0 else -4,0,8))
		add_child(patrol)
		_style_patrol(patrol,i)
