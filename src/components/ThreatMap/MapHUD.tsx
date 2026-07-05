import React from "react";
import { Threat } from "./useThreatFeed";
import { MapPin } from "lucide-react";

interface MapHUDProps {
  threats: Threat[];
}

const sevColor: Record<string, string> = {
  crit: "#FF4D6D",
  high: "#FF9F43",
  med: "#00E5FF",
  low: "#00FFC8",
};

// Shared HUD styling – compact version
const hudBase = "absolute z-30 bg-[rgba(5,10,16,0.72)] backdrop-blur-[10px] border border-[rgba(0,229,255,0.12)] rounded-xl p-2 md:p-2 text-xs font-mono text-white/80 pointer-events-auto";

export const MapHUD: React.FC<MapHUDProps> = ({ threats }) => {
  // Only display the heat density legend to keep map unobstructed
  return (
    <>
      {/* Bottom‑Left: Heat Density Legend – compact */}
      <div className={`${hudBase} left-2 bottom-2 w-48 md:w-56`}>
        <div className="flex items-center gap-1.5 text-white/40 mb-1">
          <MapPin className="h-3.5 w-3.5" />
          <span>HEAT DENSITY</span>
        </div>
        <div className="flex flex-col gap-1">
          {(["crit", "high", "med", "low"] as const).map((s) => (
            <div key={s} className="flex justify-between items-center text-white/70 text-[10px]">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sevColor[s], boxShadow: `0 0 6px ${sevColor[s]}` }} />
                <span className="uppercase" style={{ color: "#fff" }}>{s}</span>
              </div>
              <span className="text-white/40 text-[9px]">
                {s === "crit" ? "9.0‑10.0" : s === "high" ? "7.0‑8.9" : s === "med" ? "4.0‑6.9" : "0.1‑3.9"}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1 border-t border-white/5 pt-1 text-[8px] text-white/30 flex justify-between">
          <span>COORDINATES PROJ</span>
          <span>EPSG:4326 (WGS84)</span>
        </div>
      </div>
    </>
  );
};
