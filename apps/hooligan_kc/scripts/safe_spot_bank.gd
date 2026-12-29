extends StaticBody3D

@export var label: String = "Home marker"

func bank_loot() -> void:
	HkGameState.bank_loot()
