"use client";
/**
 * Howard-supplied reference component, 2026-12-18.
 * Reconstructed faithfully from Howard's pasted spec (React Flow
 * RackRoomNode, @xyflow/react Handle/Position, Tailwind): virtualized
 * rack viewport ROW_HEIGHT 36, VIEWPORT_HEIGHT 252 (7 visible),
 * OVERSCAN 2, animated room header with live-user count, slot rows
 * U01.. with label, agent-running = amber hot border + ping dot,
 * error = rose dot, onSelectSlot callback.
 * The floor build implements the same behavior in vanilla JS
 * (floor/rack.js + rooms.js); this file is the reference, not a rewrite.
 */
import { Handle, Position } from "@xyflow/react";
import { useMemo, useState } from "react";
import type { RackSlot } from "../../floor/rack-types";

export const ROW_HEIGHT = 36;
export const VIEWPORT_HEIGHT = 252;
export const OVERSCAN = 2;

export interface RackRoomNodeData {
  roomName: string;
  slots: RackSlot[];
  activeUsers: number;
  onSelectSlot?: (slot: RackSlot) => void;
}

export default function RackRoomNode({ data }: { data: RackRoomNodeData }) {
  const [scrollTop, setScrollTop] = useState(0);
  const { start, end } = useMemo(() => {
    const first = Math.floor(scrollTop / ROW_HEIGHT);
    return {
      start: Math.max(0, first - OVERSCAN),
      end: Math.min(
        data.slots.length,
        first + Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN,
      ),
    };
  }, [scrollTop, data.slots.length]);

  return (
    <div className="w-72 rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-100 shadow-xl">
      <Handle type="target" position={Position.Left} />
      <div className="flex items-center gap-2 border-b border-zinc-700 px-3 py-2">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </span>
        <span className="font-semibold">{data.roomName}</span>
        <span className="ml-auto text-xs text-zinc-400">
          {data.activeUsers} live
        </span>
      </div>
      <div
        className="overflow-y-auto"
        style={{ height: VIEWPORT_HEIGHT }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <div style={{ height: data.slots.length * ROW_HEIGHT, position: "relative" }}>
          {data.slots.slice(start, end).map((slot) => (
            <button
              key={slot.id}
              onClick={() => data.onSelectSlot?.(slot)}
              className={
                "absolute left-0 flex w-full items-center gap-2 px-3 text-left text-sm " +
                (slot.state === "agent-running"
                  ? "border border-amber-400 bg-amber-400/10"
                  : "border border-transparent")
              }
              style={{ top: slot.unitIndex * ROW_HEIGHT, height: ROW_HEIGHT }}
            >
              <span className="font-mono text-xs text-zinc-400">
                U{String(slot.unitIndex + 1).padStart(2, "0")}
              </span>
              <span className="truncate">{slot.label}</span>
              {slot.state === "agent-running" && (
                <span className="relative ml-auto flex h-2 w-2">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-amber-400 opacity-70" />
                  <span className="relative h-2 w-2 rounded-full bg-amber-400" />
                </span>
              )}
              {slot.state === "error" && (
                <span className="ml-auto h-2 w-2 rounded-full bg-rose-500" />
              )}
            </button>
          ))}
        </div>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
