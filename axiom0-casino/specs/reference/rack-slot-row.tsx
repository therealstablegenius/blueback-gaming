"use client";
/**
 * Howard-supplied reference, 2026-12-18:
 * src/features/rack-presence/rack-slot-row.tsx
 * Reconstructed faithfully from Howard's pasted spec: RackSlotRow —
 * hover/move fires onHover, leave fires onLeave, primary highlight
 * sets borderColor + 1px boxShadow ring in user color, up to 3
 * presence dots (animate-pulse, user colors), translate3d
 * positioning, transition-shadow 150ms.
 * Floor equivalent in floor/rooms.js; touch tap = focus highlight.
 */
import type { RackSlot } from "../../floor/rack-types";
import type { ActiveHighlight } from "./rack-highlight-store";

export interface RackSlotRowProps {
  slot: RackSlot;
  highlights: ActiveHighlight[];
  onHover: (slot: RackSlot) => void;
  onLeave: (slot: RackSlot) => void;
  onSelect?: (slot: RackSlot) => void;
}

export const ROW_HEIGHT = 36;

export default function RackSlotRow({
  slot, highlights, onHover, onLeave, onSelect,
}: RackSlotRowProps) {
  const primary = highlights[0];
  return (
    <button
      onMouseEnter={() => onHover(slot)}
      onMouseMove={() => onHover(slot)}
      onMouseLeave={() => onLeave(slot)}
      onClick={() => onSelect?.(slot)}
      className="absolute left-0 flex w-full items-center gap-2 px-3 text-left text-sm transition-shadow duration-150"
      style={{
        height: ROW_HEIGHT,
        transform: `translate3d(0, ${slot.unitIndex * ROW_HEIGHT}px, 0)`,
        border: "1px solid transparent",
        ...(primary
          ? { borderColor: primary.color, boxShadow: `0 0 0 1px ${primary.color}` }
          : {}),
      }}
    >
      <span className="font-mono text-xs text-zinc-400">
        U{String(slot.unitIndex + 1).padStart(2, "0")}
      </span>
      <span className="truncate">{slot.label}</span>
      <span className="ml-auto flex gap-1">
        {highlights.slice(0, 3).map((h) => (
          <span
            key={h.userId}
            className="h-2 w-2 animate-pulse rounded-full"
            style={{ backgroundColor: h.color }}
          />
        ))}
      </span>
    </button>
  );
}
