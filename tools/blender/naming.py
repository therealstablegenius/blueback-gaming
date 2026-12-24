"""AXIOM naming conventions for rigged assets. Pure Python (no bpy) so it is testable anywhere.

Objects   PREFIX_asset_name[_lodN]   CHR_ character, PRP_ prop, ENV_ environment, VEH_ vehicle
Armature  RIG_asset_name
Bones     the engine/axiom/tools/build_rig.py names (hips, upperLegL, lowerLegL, footL); .L / .R allowed
Actions   clip_name or asset_name|clip_name   e.g. walk, werewolf|run
Materials MAT_name
"""
import re

_NAME = r"[a-z0-9]+(?:_[a-z0-9]+)*"
PATTERNS = {
    "MESH": re.compile(rf"^(CHR|PRP|ENV|VEH)_{_NAME}(_lod[0-9])?$"),
    "ARMATURE": re.compile(rf"^RIG_{_NAME}$"),
    "BONE": re.compile(r"^[a-z][A-Za-z0-9_]*(\.[LR])?$"),
    "ACTION": re.compile(rf"^({_NAME}\|)?{_NAME}$"),
    "MATERIAL": re.compile(rf"^MAT_{_NAME}$"),
}


def check(kind, name):
    """Return None if valid, else a human-readable problem."""
    pattern = PATTERNS.get(kind)
    if pattern is None or pattern.match(name):
        return None
    return f"{kind.lower()} '{name}' does not match {pattern.pattern}"


if __name__ == "__main__":
    assert check("MESH", "CHR_howard_lod1") is None
    assert check("BONE", "thigh.L") is None
    assert check("BONE", "upperLegL") is None
    assert check("ACTION", "walk") is None
    assert check("ACTION", "werewolf|run") is None
    assert check("MESH", "Cube.001")
    assert check("BONE", "mixamorig:Hips")
    print("naming: ok")
