def clamp_force(newtons, limit):
    assert isinstance(newtons, (int, float)), "force must be a number"
    assert 0 < limit <= 10, "limit out of range"
    return min(newtons, limit)
