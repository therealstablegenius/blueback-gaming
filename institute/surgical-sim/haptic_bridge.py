"""Blueback University Operating Room: local haptic bridge.

Run on your own computer, next to your haptic device:

    pip install websockets
    python haptic_bridge.py

Then open bluebackgaming.com/operating-room and press Connect (it uses
ws://localhost:8765/haptics). The page streams tool events and telemetry
frames; this bridge answers with a feedback force in newtons. Replace
compute_force_n() with your device's own model, or forward the force to a
motor driver. Training use only; not a medical device.
"""
import asyncio
import json
import math

import websockets

HOST = "127.0.0.1"   # this computer only; use 0.0.0.0 only on a network you trust
PORT = 8765

# Simple spring-damper parameters for simulated tissue resistance
BASE_STIFFNESS = 1.15
CUT_RESISTANCE = 1.80
RETRACT_GAIN = 0.25
TOOL_NAMES = {"scalpel": "cut", "retractor": "retract"}


def compute_force_n(msg: dict) -> float:
    """Compute haptic feedback force (N) from an inbound Operating Room frame."""
    msg_type = msg.get("type")

    if msg_type == "tool_event":
        if msg.get("event") == "contact_start":
            return round(float(msg.get("forceN", 1.5)) + 0.6, 2)
        if msg.get("event") in ("contact_end", "session_end"):
            return 0.0

    if msg_type == "telemetry_frame":
        params = msg.get("params", {})
        tool = TOOL_NAMES.get(msg.get("tool", "cut"), msg.get("tool", "cut"))
        tip_vel = float(params.get("Tip L Vel", 0.0))       # cm/s
        cut_splits = float(params.get("Cut Splits", 0.0))
        raw_force = float(params.get("Force N", 0.0))

        if tool == "cut" and tip_vel > 0.1:
            target = CUT_RESISTANCE + 0.04 * tip_vel + 0.05 * math.sin(cut_splits * 0.4)
        elif tool == "retract" and tip_vel > 0.1:
            target = BASE_STIFFNESS + RETRACT_GAIN * math.log1p(cut_splits)
        else:
            target = raw_force

        return round(max(0.0, min(target, 12.0)), 2)

    return 0.0


async def handler(websocket):
    peer = websocket.remote_address
    print(f"[+] Client connected: {peer}")
    try:
        async for raw in websocket:
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue

            if msg.get("type") == "session_hello":
                print(f"[i] Session: {msg.get('client')} | schema={msg.get('schema')}")
                await websocket.send(json.dumps({"type": "haptic_ack", "status": "ready"}))
                continue

            force_n = compute_force_n(msg)
            if msg.get("type") == "tool_event":
                print(f"[evt] {msg.get('simId')} | {msg.get('tool')} | {msg.get('event')} -> {force_n} N")

            await websocket.send(json.dumps({"type": "haptic_feedback", "forceN": force_n}))
    except websockets.ConnectionClosed:
        pass
    finally:
        print(f"[-] Client disconnected: {peer}")


async def main():
    async with websockets.serve(handler, HOST, PORT):
        print(f"Blueback OR haptic bridge listening on ws://{HOST}:{PORT}/haptics")
        await asyncio.Future()  # run forever


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nServer stopped.")
