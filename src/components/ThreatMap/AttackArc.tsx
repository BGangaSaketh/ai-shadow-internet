import React from "react";
import { Threat } from "./useThreatFeed";

interface AttackArcProps {
  threat: Threat;
  selected?: boolean;
  dimmed?: boolean;
}

const sevColor: Record<string, string> = {
  crit: "#FF4D6D",
  high: "#FF9F43",
  med: "#00E5FF",
  low: "#00FFC8",
};

export const AttackArc: React.FC<AttackArcProps> = ({ threat, selected, dimmed }) => {
  const { sourceCoords, targetCoords, severity, status } = threat;
  
  if (!sourceCoords || !targetCoords) return null;

  const x1 = sourceCoords.x;
  const y1 = sourceCoords.y;
  const x2 = targetCoords.x;
  const y2 = targetCoords.y;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  const arcHeight = Math.max(8, dist * 0.3);
  const cx = (x1 + x2) / 2;
  const cy = Math.min(y1, y2) - arcHeight;

  const pathD = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  const color = sevColor[severity] || "#00E5FF";

  const baseOpacity = dimmed ? 0.25 : 1;
  const glowOpacity = selected
    ? (status === "Active" ? 0.45 : 0.15)
    : (status === "Active" ? 0.15 : 0.05);
  const lineOpacity = selected
    ? (status === "Active" ? 1 : 0.4)
    : (status === "Active" ? 0.7 : 0.2);

  return (
    <g style={{ opacity: baseOpacity }}>
      {/* Background soft glow path */}
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={selected ? "2" : "1.2"}
        strokeOpacity={glowOpacity}
        vectorEffect="non-scaling-stroke"
      />
      {/* Active dash path */}
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={selected ? "1.2" : "0.8"}
        strokeOpacity={lineOpacity}
        className={status === "Active" ? "animate-dash" : ""}
        style={{
          strokeDasharray: "4 4",
          animationDuration: status === "Active" ? "6s" : "20s",
          filter: selected ? `drop-shadow(0 0 3px ${color})` : undefined,
        }}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  );
};
