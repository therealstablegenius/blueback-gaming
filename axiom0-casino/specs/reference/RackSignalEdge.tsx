"use client";
/**
 * Howard-supplied reference component, 2026-12-18.
 * Reconstructed faithfully from Howard's pasted spec: React Flow
 * BaseEdge + getSmoothStepPath, amber (#fbbf24) r=4 pulse circle
 * traveling the edge path via animateMotion dur=1.4s
 * repeatCount="indefinite" when data.active.
 * Floor equivalent: smooth-step SVG connectors in rooms.js, pulse
 * only when the connection is genuinely active.
 */
import { BaseEdge, getSmoothStepPath, type EdgeProps } from "@xyflow/react";

export default function RackSignalEdge(props: EdgeProps) {
  const [edgePath] = getSmoothStepPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
  });
  const active = Boolean((props.data as { active?: boolean } | undefined)?.active);
  return (
    <>
      <BaseEdge id={props.id} path={edgePath} style={props.style} />
      {active && (
        <circle r={4} fill="#fbbf24">
          <animateMotion dur="1.4s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}
    </>
  );
}
