"""
AXIOM0 Serial Frame Reader — the wire side of the Hardware Bridge.

Operational rule (Howard, 2026-12-24): pair BillAcceptorBridge with a
pyserial reader loop that verifies CRC/checksums BEFORE constructing a
HardwareFrame, and drop any frame whose event_seq already exists in
escrow_sessions.

Wire format (transport layer, protocol-independent):
    [JSON payload bytes][CRC-16/CCITT-FALSE of payload, 2 bytes big-endian]
Protocol adapters for ID-003 / CCNET / ccTalk translate their native frames
into this envelope (or replace decode_envelope) — the CRC gate and the
event_seq dedupe gate below do not change.

pyserial is imported lazily inside run_serial(), so this module imports and
tests cleanly with no hardware attached. No network, no real devices here.
"""
import json
from typing import Any, Callable, Dict, Optional

from axiom0_fx_engine import ConstraintViolation
from axiom0_hardware_bridge import BillAcceptorBridge, HardwareFrame


def crc16_ccitt_false(data: bytes, init: int = 0xFFFF) -> int:
    crc = init
    for byte in data:
        crc ^= byte << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) & 0xFFFF if crc & 0x8000 else (crc << 1) & 0xFFFF
    return crc


def encode_envelope(payload: Dict[str, Any]) -> bytes:
    body = json.dumps(payload, sort_keys=True).encode("utf-8")
    return body + crc16_ccitt_false(body).to_bytes(2, "big")


def decode_envelope(raw: bytes) -> Dict[str, Any]:
    if len(raw) < 3:
        raise ConstraintViolation("Frame too short to carry payload + CRC16.")
    body, crc_bytes = raw[:-2], raw[-2:]
    expected = int.from_bytes(crc_bytes, "big")
    actual = crc16_ccitt_false(body)
    if actual != expected:
        raise ConstraintViolation(f"CRC_MISMATCH: computed {actual:#06x}, frame carries {expected:#06x}")
    return json.loads(body.decode("utf-8"))


class SerialFrameReader:
    """
    Reads framed bytes from any source, applies the two gates in order —
    1) CRC verify, 2) event_seq dedupe against escrow_sessions —
    and only then constructs a HardwareFrame for the bridge.
    """

    def __init__(self, bridge: BillAcceptorBridge):
        self.bridge = bridge
        self.dropped_crc = 0
        self.dropped_duplicate = 0
        self.accepted = 0

    def _seq_already_seen(self, device_id: str, event_seq: str) -> bool:
        row = self.bridge.engine.conn.execute(
            "SELECT 1 FROM escrow_sessions WHERE device_id = ? AND event_seq = ?",
            (device_id, event_seq),
        ).fetchone()
        return row is not None

    def ingest_bytes(self, raw: bytes) -> Optional[Dict[str, Any]]:
        try:
            payload = decode_envelope(raw)
        except ConstraintViolation:
            self.dropped_crc += 1
            return None

        device_id = payload["device_id"]
        event_seq = payload["event_seq"]
        # Escrow-bearing events dedupe on (device_id, event_seq); a replayed
        # STACKED/RETURNED for an existing session is a duplicate delivery,
        # not a new event, once its session already reached a terminal state.
        if payload["event_type"].upper() in ("ESCROW", "PULSE"):
            if self._seq_already_seen(device_id, event_seq):
                self.dropped_duplicate += 1
                return None

        frame = HardwareFrame(
            device_id=device_id,
            protocol=payload.get("protocol", "SIM"),
            event_type=payload["event_type"],
            event_seq=event_seq,
            bill_cents=int(payload.get("bill_cents", 0)),
            pulse_weight_cents=int(payload.get("pulse_weight_cents", 100)),
            user_id=payload.get("user_id", "walkup"),
            credit_asset=payload.get("credit_asset", "USDC"),
            fee_bps=int(payload.get("fee_bps", 0)),
            timestamp=payload.get("timestamp"),
        )
        result = self.bridge.ingest_frame(frame)
        self.accepted += 1
        return result

    def run_serial(self, port: str, baud: int = 9600, on_result: Optional[Callable[[Any], None]] = None) -> None:
        """Blocking pyserial loop for a real cabinet. Hardware-only path:
        pyserial is imported here, never at module import time."""
        import serial  # pyserial

        with serial.Serial(port, baud, timeout=1) as ser:
            buffer = b""
            while True:
                chunk = ser.read(256)
                if not chunk:
                    continue
                buffer += chunk
                # Newline-delimited envelopes on the wire.
                while b"\n" in buffer:
                    line, buffer = buffer.split(b"\n", 1)
                    if line.strip():
                        result = self.ingest_bytes(line.strip())
                        if on_result:
                            on_result(result)
