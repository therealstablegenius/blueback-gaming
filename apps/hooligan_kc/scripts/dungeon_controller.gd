extends Node3D

@export var jail_mode: bool = false

func _ready() -> void:
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	# All imagery is abstract and non-graphic. The antagonist chooses the label;
	# the sequence shows no mechanism or instructions.
	var world := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.018, 0.012, 0.02) if not jail_mode else Color(0.035, 0.05, 0.09)
	world.environment = env
	add_child(world)
	var camera := Camera3D.new()
	camera.position = Vector3(0, 1.7, 8)
	camera.current = true
	add_child(camera)
	for i in range(5):
		var silhouette := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(0.45, 4, 0.6)
		silhouette.mesh = box
		silhouette.position = Vector3(-5.0 + i * 2.5, 1.8, -2)
		add_child(silhouette)
	var light := OmniLight3D.new()
	light.position = Vector3(0, 3, 1)
	light.light_color = Color(0.95, 0.15, 0.10) if not jail_mode else Color(0.25, 0.55, 1)
	light.light_energy = 2.3
	light.omni_range = 15
	add_child(light)
	var canvas := CanvasLayer.new()
	add_child(canvas)
	var center := CenterContainer.new()
	canvas.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var column := VBoxContainer.new()
	column.custom_minimum_size = Vector2(480, 0)
	column.add_theme_constant_override("separation", 18)
	center.add_child(column)
	var title := Label.new()
	title.text = "ARRESTED" if jail_mode else "THE FOUNDRY"
	title.add_theme_font_size_override("font_size", 48)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	column.add_child(title)
	var message := Label.new()
	var machine := HkGameState.selected_machine if not HkGameState.selected_machine.is_empty() else "Silent Wheel"
	if jail_mode:
		message.text = "Your run ended in police custody.\nCarried cash lost. Previously banked cash remains."
	else:
		message.text = "The Engineer selected: %s\nThe lights go dark. Darius does not survive.\nCarried cash lost. Previously banked cash remains." % machine
	message.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	message.add_theme_font_size_override("font_size", 20)
	column.add_child(message)
	var retry := Button.new()
	retry.text = "RETURN TO TITLE"
	retry.custom_minimum_size.y = 54
	retry.pressed.connect(HkGameState.retry)
	column.add_child(retry)
