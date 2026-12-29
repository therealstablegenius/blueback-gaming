extends Node

signal state_changed
signal arrest_imminent
signal capture_started(reason: String)

const MAIN_SCENE := "res://scenes/main_alley.tscn"
const JAIL_SCENE := "res://scenes/jail_screen.tscn"
const FOUNDRY_SCENE := "res://scenes/dungeon_fail.tscn"
const MACHINES: Array[String] = ["Iron Crown", "Silent Wheel", "Hollow Gate"]

@export var max_heat: float = 100.0
@export var police_trigger_heat: float = 100.0
var hidden_cash: int = 0
var carried_cash: int = 0
var banked_this_run: int = 0
var heat: float = 0.0
var family_suspicion: float = 0.0
var time_left: float = 150.0
var stamina: float = 100.0
var is_captured: bool = false
var phase: String = "menu"
var capture_reason: String = ""
var selected_machine: String = ""
var notices: String = ""
var _police_notified: bool = false
var _route_enabled: bool = true
var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	_rng.randomize()
	_register_inputs()

func _register_inputs() -> void:
	var bindings := {
		"move_forward": KEY_W, "move_back": KEY_S, "move_left": KEY_A, "move_right": KEY_D,
		"sprint": KEY_SHIFT, "dash": KEY_ALT, "jump": KEY_SPACE, "interact": KEY_E,
		"debug_heat_up": KEY_F7, "debug_capture_dungeon": KEY_F8, "debug_capture_jail": KEY_F9
	}
	for action in bindings:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
		if InputMap.action_get_events(action).is_empty():
			var key := InputEventKey.new()
			key.physical_keycode = bindings[action]
			InputMap.action_add_event(action, key)

func reset_run() -> void:
	carried_cash = 0
	banked_this_run = 0
	heat = 0.0
	family_suspicion = 0.0
	time_left = 150.0
	stamina = 100.0
	is_captured = false
	_police_notified = false
	capture_reason = ""
	selected_machine = ""
	phase = "menu"
	notices = "Two cash crates. Return to the home marker."
	state_changed.emit()

func start_run() -> void:
	if phase != "menu":
		return
	phase = "run"
	state_changed.emit()

func is_active() -> bool:
	return phase == "run" and not is_captured

func _process(delta: float) -> void:
	if not is_active():
		return
	time_left = maxf(0.0, time_left - delta)
	if time_left <= 0.0:
		family_suspicion = minf(100.0, family_suspicion + delta * 2.0)

func add_carried_cash(amount: int) -> void:
	if not is_active() or amount <= 0:
		return
	carried_cash += amount
	notices = "Cash collected. The city remembers."
	add_heat(float(amount) * 0.14)

func bank_loot() -> void:
	if not is_active() or carried_cash <= 0:
		return
	var amount := carried_cash
	hidden_cash += amount
	banked_this_run += amount
	carried_cash = 0
	heat = maxf(0.0, heat - 25.0)
	family_suspicion = minf(100.0, family_suspicion + 18.0)
	_police_notified = heat >= minf(police_trigger_heat, max_heat)
	notices = "Cash recorded at home. Family suspicion is rising."
	if banked_this_run >= 500:
		phase = "complete"
		notices = "You made it home. Consequences follow."
	state_changed.emit()

func add_heat(delta_heat: float) -> void:
	if not is_active():
		return
	heat = clampf(heat + delta_heat, 0.0, max_heat)
	var threshold := minf(police_trigger_heat, max_heat)
	if heat >= threshold and not _police_notified:
		_police_notified = true
		arrest_imminent.emit()
		trigger_capture("police")
	state_changed.emit()

func capture_destination(reason: String) -> String:
	return JAIL_SCENE if reason == "police" else FOUNDRY_SCENE

func trigger_capture(reason: String = "dealer") -> void:
	if not is_active():
		return
	is_captured = true
	phase = "captured"
	capture_reason = "police" if reason == "police" else "dealer"
	carried_cash = 0
	if capture_reason == "dealer":
		selected_machine = MACHINES[_rng.randi_range(0, MACHINES.size() - 1)]
	state_changed.emit()
	capture_started.emit(capture_reason)
	if _route_enabled:
		call_deferred("_route_capture", capture_reason)

func _route_capture(reason: String) -> void:
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	var result := get_tree().change_scene_to_file(capture_destination(reason))
	if result != OK:
		push_error("Hooligan KC capture scene failed: %s" % result)

func retry() -> void:
	var result := get_tree().change_scene_to_file(MAIN_SCENE)
	if result != OK:
		push_error("Failed to load Hooligan KC main scene")

# Headless tests override routing only inside debug builds.
func set_test_routing(enabled: bool) -> void:
	if OS.is_debug_build():
		_route_enabled = enabled

func clear_campaign_for_test() -> void:
	if OS.is_debug_build():
		hidden_cash = 0
