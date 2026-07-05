// src/components/ThreatMap/RegionTooltip.tsx

import React, { useMemo } from "react";
import { Threat } from "./useThreatFeed";

interface RegionTooltipProps {
  regionName: string;
  regionCountries: string[];
  x: number;
  y: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
  threats: Threat[];
}

const SEVERITY_WEIGHTS: Record<string, number> = {
  crit: 4,
  high: 3,
  med: 2,
  low: 1,
};

function getRiskLevel(score: number): { label: string; color: string } {
  if (score === 0) return { label: "CLEAR", color: "#00FFC8" };
  if (score <= 5) return { label: "LOW", color: "#00FFC8" };
  if (score <= 12) return { label: "MODERATE", color: "#F5C451" };
  if (score <= 24) return { label: "HIGH", color: "#FF8A4C" };
  return { label: "CRITICAL", color: "#FF4D6D" };
}

// Normalize: does a threat's country match any country in the region's explicit list?
function threatBelongsToRegion(threat: Threat, regionCountries: string[]): boolean {
  const src = threat.sourceCountry.toLowerCase();
  const tgt = threat.targetCountry.toLowerCase();
  return regionCountries.some(c => {
    const lc = c.toLowerCase();
    return src.includes(lc) || tgt.includes(lc) || lc.includes(src) || lc.includes(tgt);
  });
}

export const RegionTooltip: React.FC<RegionTooltipProps> = ({
  regionName,
  regionCountries,
  x,
  y,
  containerRef,
  threats,
}) => {
  const TOOLTIP_W = 240;
  const TOOLTIP_H = 210;
  const OFFSET = 16;

  const metrics = useMemo(() => {
    const regionThreats = threats.filter(
      (t) => t.status === "Active" && threatBelongsToRegion(t, regionCountries)
    );

    const total = regionThreats.length;
    const critical = regionThreats.filter((t) => t.severity === "crit").length;

    // Top sector by frequency
    const sectorMap: Record<string, number> = {};
    regionThreats.forEach((t) => {
      const s = t.targetIndustry || t.sector || "General IT";
      sectorMap[s] = (sectorMap[s] || 0) + 1;
    });
    const topSector =
      Object.entries(sectorMap).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

    // Risk score
    const riskScore = regionThreats.reduce(
      (acc, t) => acc + (SEVERITY_WEIGHTS[t.severity] || 1),
      0
    );
    const risk = getRiskLevel(riskScore);

    return { total, critical, topSector, risk };
  }, [threats, regionName]);

  // Boundary-aware positioning
  const containerRect = containerRef.current?.getBoundingClientRect();
  const containerW = containerRef.current?.offsetWidth ?? 800;
  const containerH = containerRef.current?.offsetHeight ?? 450;

  let left = x + OFFSET;
  let top = y + OFFSET;

  if (left + TOOLTIP_W > containerW - 8) {
    left = x - TOOLTIP_W - OFFSET;
  }
  if (top + TOOLTIP_H > containerH - 8) {
    top = y - TOOLTIP_H - OFFSET;
  }
  left = Math.max(8, left);
  top = Math.max(8, top);

  const critColor = "#FF4D6D";

  return (
    <div
      className="absolute z-50 pointer-events-none"
      style={{
        left,
        top,
        width: TOOLTIP_W,
        animation: "tooltipIn 150ms ease-out forwards",
      }}
    >
      <div
        style={{
          background: "rgba(8, 16, 24, 0.96)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(0, 229, 255, 0.35)",
          borderRadius: 10,
          boxShadow: "0 0 20px rgba(0, 229, 255, 0.12)",
          padding: "12px 14px",
          fontFamily: "monospace",
        }}
      >
        {/* Region header */}
        <div
          style={{
            color: "#00E5FF",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            borderBottom: "1px solid rgba(0, 229, 255, 0.12)",
            paddingBottom: 8,
            marginBottom: 10,
          }}
        >
          {regionName}
          <span
            style={{
              float: "right",
              color: "rgba(255,255,255,0.25)",
              fontSize: 8,
              letterSpacing: "0.08em",
              fontWeight: 400,
              lineHeight: "14px",
            }}
          >
            REGION INTEL
          </span>
        </div>

        {/* Metrics */}
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          <MetricRow
            label="ACTIVE THREATS"
            value={metrics.total}
            valueColor={metrics.total > 0 ? "#FFFFFF" : "#00FFC8"}
          />
          <MetricRow
            label="CRITICAL"
            value={metrics.critical}
            valueColor={metrics.critical > 0 ? critColor : "#00FFC8"}
          />
          <MetricRow
            label="TOP SECTOR"
            value={metrics.topSector}
            valueColor="#FFFFFF"
            small
          />
          <MetricRow
            label="RISK LEVEL"
            value={metrics.risk.label}
            valueColor={metrics.risk.color}
          />
        </div>

        {/* Footer hint */}
        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: "1px solid rgba(255,255,255,0.04)",
            color: "rgba(255,255,255,0.28)",
            fontSize: 8,
            lineHeight: 1.5,
            textAlign: "center",
            letterSpacing: "0.04em",
          }}
        >
          Click moving attack particles
          <br />
          for detailed intelligence
        </div>
      </div>
    </div>
  );
};

interface MetricRowProps {
  label: string;
  value: string | number;
  valueColor?: string;
  small?: boolean;
}

const MetricRow: React.FC<MetricRowProps> = ({ label, value, valueColor = "#FFFFFF", small }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
    <span
      style={{
        color: "rgba(255,255,255,0.38)",
        fontSize: 8.5,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        flex: 1,
      }}
    >
      {label}
    </span>
    <span
      style={{
        color: valueColor,
        fontSize: small ? 9 : 11,
        fontWeight: 700,
        letterSpacing: small ? "0.03em" : "0.06em",
        textAlign: "right",
        maxWidth: 110,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      }}
    >
      {value}
    </span>
  </div>
);
