extends Node

var failures: int = 0

func _check(condition: bool, description: String) -> void:
	if not condition:
		failures += 1
		push_error("FAIL: " + description)
	else:
		print("PASS: " + description)

func _ready() -> void:
	if not OS.is_debug_build():
		push_error("Run the smoke scene with the Godot editor/debug binary.")
		get_tree().quit(2)
		return
	HkGameState.set_test_routing(false)
	HkGameState.clear_campaign_for_test()
	HkGameState.reset_run()
	HkGameState.start_run()
	HkGameState.add_carried_cash(250)
	_check(HkGameState.carried_cash == 250, "cash enters carried balance")
	_check(HkGameState.hidden_cash == 0, "hidden cash unchanged before banking")
	HkGameState.bank_loot()
	_check(HkGameState.hidden_cash == 250 and HkGameState.carried_cash == 0, "bank moves carried cash exactly once")
	HkGameState.bank_loot()
	_check(HkGameState.hidden_cash == 250, "empty bank interaction is idempotent")
	HkGameState.add_carried_cash(170)
	HkGameState.trigger_capture("dealer")
	_check(HkGameState.is_captured and HkGameState.capture_reason == "dealer", "dealer capture claims run")
	_check(HkGameState.carried_cash == 0 and HkGameState.hidden_cash == 250, "capture clears only carried cash")
	_check(HkGameState.selected_machine in HkGameState.MACHINES, "antagonist selects one approved fictional label")
	HkGameState.trigger_capture("police")
	_check(HkGameState.capture_reason == "dealer", "duplicate capture ignored")
	HkGameState.reset_run()
	HkGameState.start_run()
	_check(not HkGameState.is_captured and HkGameState.heat == 0 and HkGameState.hidden_cash == 250, "restart resets run and keeps session total")
	HkGameState.add_heat(HkGameState.max_heat)
	_check(HkGameState.capture_reason == "police" and HkGameState.is_captured, "max heat initiates police capture")
	_check(HkGameState.capture_destination("police") == HkGameState.JAIL_SCENE, "police destination")
	_check(HkGameState.capture_destination("dealer") == HkGameState.FOUNDRY_SCENE, "dealer destination")
	HkGameState.reset_run()
	HkGameState.start_run()
	HkGameState.add_carried_cash(250)
	HkGameState.bank_loot()
	HkGameState.add_carried_cash(250)
	HkGameState.bank_loot()
	_check(HkGameState.phase == "complete" and HkGameState.banked_this_run == 500, "two deposits complete run")
	for path in ["main_alley", "player_hooligan", "stash_node", "dealer_patrol", "parent_stash_zone", "dungeon_fail", "jail_screen"]:
		var scene: Resource = load("res://scenes/%s.tscn" % path)
		_check(scene is PackedScene, "loads " + path)
	HkGameState.set_test_routing(true)
	print("Hooligan KC smoke failures: %d" % failures)
	get_tree().quit(0 if failures == 0 else 1)
