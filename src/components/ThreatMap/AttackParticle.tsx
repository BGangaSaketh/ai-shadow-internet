import React, { useState } from "react";
import { Threat } from "./useThreatFeed";

interface AttackParticleProps {
  threat: Threat;
  onClick?: (threat: Threat) => void;
  selected?: boolean;
  dimmed?: boolean;
}

const sevColor: Record<string, string> = {
  crit: "#FF4D6D",
  high: "#FF9F43",
  med: "#00E5FF",
  low: "#00FFC8",
};

export const AttackParticle: React.FC<AttackParticleProps> = ({ threat, onClick, selected, dimmed }) => {
  const { sourceCoords, targetCoords, severity, status } = threat;
  const [hovered, setHovered] = useState(false);

  if (status !== "Active" || !sourceCoords || !targetCoords) return null;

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

  const duration = Math.max(1.5, Math.min(3.5, dist * 0.05)) + "s";

  const isActive = hovered || selected;
  const particleR = isActive ? 1.4 : 1;
  const coreR = isActive ? 0.9 : 0.6;
  const glowColor = isActive ? color : color;
  const glowSpread = isActive ? `0 0 6px ${color}, 0 0 12px ${color}88` : `0 0 4px ${color}`;

  const baseOpacity = dimmed ? 0.3 : 1;

  return (
    <g
      style={{
        pointerEvents: "auto",
        cursor: onClick ? "pointer" : "default",
        opacity: baseOpacity,
        transition: "opacity 300ms ease",
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick(threat);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Large invisible hit area — fillOpacity near-zero so interior receives pointer events */}
      <circle r="14" fill="rgba(0,0,0,0.001)" style={{ pointerEvents: 'all' }}>
        <animateMotion dur={duration} repeatCount="indefinite" path={pathD} />
      </circle>

      {/* Outer glow */}
      <circle r={particleR} fill={color} opacity="0.85">
        <animateMotion dur={duration} repeatCount="indefinite" path={pathD} />
      </circle>

      {/* Core bright particle */}
      <circle r={coreR} fill="#FFFFFF">
        <animateMotion dur={duration} repeatCount="indefinite" path={pathD} />
      </circle>

      {/* Selected pulse ring */}
      {selected && (
        <circle r="2.2" fill="none" stroke={color} strokeWidth="0.5" strokeOpacity="0.7">
          <animateMotion dur={duration} repeatCount="indefinite" path={pathD} />
        </circle>
      )}
    </g>
  );
};
