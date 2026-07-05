import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useThreatFeed, Threat } from "./useThreatFeed";
import { AttackArc } from "./AttackArc";
import { AttackParticle } from "./AttackParticle";
import { PulseMarker } from "./PulseMarker";
import { ThreatPopup } from "./ThreatPopup";
import { MapHUD } from "./MapHUD";
import { RegionTooltip } from "./RegionTooltip";
import { Loader2, RefreshCw, AlertTriangle, ShieldCheck, Eye, EyeOff, Filter, Globe, Activity } from "lucide-react";

// Region classifier for filtering dropdowns
function getRegion(country: string): string {
  const c = country.toLowerCase();
  if (c.includes("usa") || c.includes("canada") || c.includes("brazil") || c.includes("america")) return "Americas";
  if (c.includes("germany") || c.includes("uk") || c.includes("united kingdom") || c.includes("russia") || c.includes("ukraine") || c.includes("iceland")) return "Europe";
  if (c.includes("china") || c.includes("japan") || c.includes("india") || c.includes("philippines") || c.includes("indonesia")) return "Asia";
  if (c.includes("australia")) return "Oceania";
  if (c.includes("egypt") || c.includes("nigeria") || c.includes("south africa")) return "Africa";
  return "Other";
}

const sevColor: Record<string, string> = {
  crit: "text-[#FF4D6D] border-[#FF4D6D]/30 bg-[#FF4D6D]/5",
  high: "text-[#FF9F43] border-[#FF9F43]/30 bg-[#FF9F43]/5",
  med: "text-[#00E5FF] border-[#00E5FF]/30 bg-[#00E5FF]/5",
  low: "text-[#00FFC8] border-[#00FFC8]/30 bg-[#00FFC8]/5",
};

// SVG region path data — continent/region level matching country keywords
interface MapRegion {
  id: string;        // display name / region name
  countries: string[]; // country names that belong to this region
  path: string;      // SVG path
}

const MAP_REGIONS: MapRegion[] = [
  {
    id: "North America",
    countries: ["USA", "Canada"],
    path: "M 8 13 L 12 11 L 18 10 L 25 10 L 32 8 L 36 10 L 37 12 L 35 15 L 37 17 L 34 22 L 32 24 L 30 22 L 29 24 L 27 23 L 26 25 L 24 25 L 23 28 L 24 30 L 22 32 L 20 30 L 18 31 L 17 33 L 16 34 L 14 36 L 12 37 L 11 36 L 12 32 L 10 30 L 9 28 L 8 26 L 9 24 L 7 24 L 6 22 L 6 20 L 5 18 L 6 15 Z",
  },
  {
    id: "South America",
    countries: ["Brazil"],
    path: "M 21 34 L 24 35 L 26 38 L 29 42 L 30 46 L 29 50 L 27 54 L 25 56 L 23 58 L 22 59 L 21 59 L 21 56 L 20 53 L 19 50 L 18 47 L 17 43 L 17 40 L 18 37 Z",
  },
  {
    id: "Greenland",
    countries: ["Iceland"],
    path: "M 33 8 L 38 6 L 40 10 L 38 14 L 35 15 L 32 12 Z",
  },
  {
    id: "Europe & Russia",
    countries: ["United Kingdom", "Germany", "Ukraine", "Russia", "Iceland"],
    path: "M 42 18 L 45 16 L 49 15 L 53 14 L 58 13 L 64 12 L 70 12 L 76 11 L 82 12 L 88 13 L 90 15 L 89 18 L 87 20 L 86 23 L 88 25 L 87 28 L 85 30 L 83 31 L 84 33 L 81 35 L 79 38 L 76 39 L 75 41 L 74 38 L 73 37 L 74 34 L 72 32 L 70 33 L 69 35 L 68 33 L 66 31 L 64 32 L 63 35 L 62 33 L 60 32 L 58 34 L 56 32 L 54 30 L 52 28 L 50 27 L 48 26 L 46 25 L 45 23 L 43 23 L 42 21 Z",
  },
  {
    id: "Africa",
    countries: ["Egypt", "Nigeria", "South Africa"],
    path: "M 44 26 L 48 25 L 52 26 L 55 28 L 56 31 L 58 34 L 59 37 L 57 41 L 56 45 L 54 49 L 52 52 L 51 52 L 50 49 L 49 46 L 48 43 L 46 40 L 44 38 L 42 36 L 41 33 L 41 30 L 43 28 Z",
  },
  {
    id: "Asia Pacific",
    countries: ["India", "China", "Japan", "Philippines", "Indonesia", "Australia"],
    path: "M 62 28 L 68 22 L 78 18 L 88 20 L 94 24 L 96 30 L 94 38 L 90 48 L 88 58 L 82 66 L 76 68 L 70 62 L 62 55 L 58 48 L 60 38 Z",
  },
  {
    id: "Australia",
    countries: ["Australia"],
    path: "M 78 44 L 82 43 L 85 45 L 86 48 L 85 51 L 82 53 L 79 52 L 77 50 L 76 47 Z",
  },
];

// Normalize: does a threat's country match a region's country list?
function threatBelongsToRegion(threat: Threat, region: MapRegion): boolean {
  const matchCountry = (c: string, list: string[]) =>
    list.some(l => c.toLowerCase().includes(l.toLowerCase()) || l.toLowerCase().includes(c.toLowerCase()));
  return matchCountry(threat.sourceCountry, region.countries) ||
    matchCountry(threat.targetCountry, region.countries);
}

export default function ThreatMap() {
  const {
    threats,
    selectedThreat,
    isLoading,
    error,
    selectThreat,
    clearSelection,
    triggerSimulatedError,
    clearSimulatedError,
    setThreats
  } = useThreatFeed();

  const [showDebug, setShowDebug] = useState(false);

  // Filters State
  const [selectedSeverity, setSelectedSeverity] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSourceRegion, setSelectedSourceRegion] = useState<string>("all");
  const [selectedTargetRegion, setSelectedTargetRegion] = useState<string>("all");

  // Region hover state — local only, never touches global store
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // Visibility Pause support
  const isTabActive = useRef(true);
  useEffect(() => {
    const handleVisibility = () => {
      isTabActive.current = document.visibilityState === "visible";
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const triggerEmptyState = () => {
    setThreats([]);
    clearSelection();
  };

  // Filter application
  const filteredThreats = useMemo(() => {
    return threats.filter((t) => {
      const sevMatch = selectedSeverity === "all" || t.severity === selectedSeverity;
      const catMatch = selectedCategory === "all" || t.category === selectedCategory;
      const srcMatch = selectedSourceRegion === "all" || getRegion(t.sourceCountry) === selectedSourceRegion;
      const tgtMatch = selectedTargetRegion === "all" || getRegion(t.targetCountry) === selectedTargetRegion;
      return sevMatch && catMatch && srcMatch && tgtMatch;
    });
  }, [threats, selectedSeverity, selectedCategory, selectedSourceRegion, selectedTargetRegion]);

  const activeThreats = filteredThreats.filter((t) => t.status === "Active");

  // Calculate location intensities for the heatmap overlay
  const locationIntensities = useMemo(() => {
    const intensities: Record<string, { x: number; y: number; weight: number; severity: string }> = {};
    activeThreats.forEach((t) => {
      if (!t.targetCoords) return;
      const key = `${t.targetCoords.x},${t.targetCoords.y}`;
      const weight = t.severity === "crit" ? 40 : t.severity === "high" ? 25 : t.severity === "med" ? 15 : 8;

      if (intensities[key]) {
        intensities[key].weight += weight;
        if (t.severity === "crit" || (t.severity === "high" && intensities[key].severity !== "crit")) {
          intensities[key].severity = t.severity;
        }
      } else {
        intensities[key] = {
          x: t.targetCoords.x,
          y: t.targetCoords.y,
          weight,
          severity: t.severity
        };
      }
    });
    return Object.values(intensities);
  }, [activeThreats]);

  // Mouse move handler — local state only, no store updates
  const handleMapMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = mapContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltipPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }, []);

  const handleRegionMouseEnter = useCallback((regionId: string) => {
    setHoveredRegionId(regionId);
  }, []);

  const handleRegionMouseLeave = useCallback(() => {
    setHoveredRegionId(null);
  }, []);

  // Mobile tap on region
  const handleRegionTap = useCallback((regionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHoveredRegionId(prev => prev === regionId ? null : regionId);
  }, []);

  // Close region tooltip when clicking outside map
  const handleMapClick = useCallback((e: React.MouseEvent) => {
    setHoveredRegionId(null);
  }, []);

  const hasSelection = !!selectedThreat;

  return (
    <>
      <style>{`
        @keyframes tooltipIn {
          from { opacity: 0; transform: scale(0.96) translateY(4px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>

      <section className="relative z-10 isolate py-12 bg-[#05070A]/50">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          
          {/* Dynamic Controls Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-black/40 border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-white">
              <Filter className="h-4 w-4 text-[#00E5FF]" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider">Operational Inlets Filter</span>
            </div>

            <div className="flex flex-wrap gap-3">
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] text-white font-mono outline-none focus:border-[#00E5FF]/40"
              >
                <option className="bg-[#05070A]" value="all">SEVERITY: ALL</option>
                <option className="bg-[#05070A] text-[#FF4D6D]" value="crit">CRITICAL</option>
                <option className="bg-[#05070A] text-[#FF9F43]" value="high">HIGH</option>
                <option className="bg-[#05070A] text-[#00E5FF]" value="med">MEDIUM</option>
                <option className="bg-[#05070A] text-[#00FFC8]" value="low">LOW</option>
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] text-white font-mono outline-none focus:border-[#00E5FF]/40"
              >
                <option className="bg-[#05070A]" value="all">CATEGORY: ALL</option>
                <option className="bg-[#05070A]" value="Ransomware">Ransomware</option>
                <option className="bg-[#05070A]" value="DDoS">DDoS Attack</option>
                <option className="bg-[#05070A]" value="Phishing">Phishing Campaign</option>
                <option className="bg-[#05070A]" value="Malware">Malware Outbreak</option>
                <option className="bg-[#05070A]" value="Exploit">Exploit/RCE</option>
              </select>

              <select
                value={selectedSourceRegion}
                onChange={(e) => setSelectedSourceRegion(e.target.value)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] text-white font-mono outline-none focus:border-[#00E5FF]/40"
              >
                <option className="bg-[#05070A]" value="all">SOURCE REGION: ALL</option>
                <option className="bg-[#05070A]" value="Americas">Americas</option>
                <option className="bg-[#05070A]" value="Europe">Europe</option>
                <option className="bg-[#05070A]" value="Asia">Asia</option>
                <option className="bg-[#05070A]" value="Africa">Africa</option>
                <option className="bg-[#05070A]" value="Oceania">Oceania</option>
              </select>

              <select
                value={selectedTargetRegion}
                onChange={(e) => setSelectedTargetRegion(e.target.value)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] text-white font-mono outline-none focus:border-[#00E5FF]/40"
              >
                <option className="bg-[#05070A]" value="all">TARGET REGION: ALL</option>
                <option className="bg-[#05070A]" value="Americas">Americas</option>
                <option className="bg-[#05070A]" value="Europe">Europe</option>
                <option className="bg-[#05070A]" value="Asia">Asia</option>
                <option className="bg-[#05070A]" value="Africa">Africa</option>
                <option className="bg-[#05070A]" value="Oceania">Oceania</option>
              </select>
            </div>
          </div>

          {/* Console Workspace Split Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* Main Visual Map Container */}
            <div className="lg:col-span-2 overflow-hidden rounded-3xl border border-white/10 bg-black/40 p-4 backdrop-blur-xl md:p-6 shadow-[0_20px_50px_-20px_rgba(0,229,255,0.2)] relative group">
              <div
                ref={mapContainerRef}
                className="relative aspect-[4/3] md:aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#040810] via-[#05070A] to-[#090514] flex items-center justify-center"
                onMouseMove={handleMapMouseMove}
                onClick={handleMapClick}
              >
                
                {/* Layer 1: Static dot-pattern world map (decorative, non-interactive) */}
                <svg
  viewBox="0 0 100 60"
  className="absolute inset-0 h-full w-full select-none"
  style={{ pointerEvents: "none" }}
  preserveAspectRatio="none"
>
                  <defs>
                    <pattern id="world-dots" width="1.2" height="1.2" patternUnits="userSpaceOnUse">
                      <circle cx="0.4" cy="0.4" r="0.3" fill="#00E5FF" fillOpacity="0.45" />
                    </pattern>
                  </defs>
                  <path d="M 33 8 L 38 6 L 40 10 L 38 14 L 35 15 L 32 12 Z" fill="url(#world-dots)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.15" />
                  <path d="M 8 13 L 12 11 L 18 10 L 25 10 L 32 8 L 36 10 L 37 12 L 35 15 L 37 17 L 34 22 L 32 24 L 30 22 L 29 24 L 27 23 L 26 25 L 24 25 L 23 28 L 24 30 L 22 32 L 20 30 L 18 31 L 17 33 L 16 34 L 14 36 L 12 37 L 11 36 L 12 32 L 10 30 L 9 28 L 8 26 L 9 24 L 7 24 L 6 22 L 6 20 L 5 18 L 6 15 Z" fill="url(#world-dots)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.15" />
                  <path d="M 21 34 L 24 35 L 26 38 L 29 42 L 30 46 L 29 50 L 27 54 L 25 56 L 23 58 L 22 59 L 21 59 L 21 56 L 20 53 L 19 50 L 18 47 L 17 43 L 17 40 L 18 37 Z" fill="url(#world-dots)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.15" />
                  <path d="M 42 18 L 45 16 L 49 15 L 53 14 L 58 13 L 64 12 L 70 12 L 76 11 L 82 12 L 88 13 L 90 15 L 89 18 L 87 20 L 86 23 L 88 25 L 87 28 L 85 30 L 83 31 L 84 33 L 81 35 L 79 38 L 76 39 L 75 41 L 74 38 L 73 37 L 74 34 L 72 32 L 70 33 L 69 35 L 68 33 L 66 31 L 64 32 L 63 35 L 62 33 L 60 32 L 58 34 L 56 32 L 54 30 L 52 28 L 50 27 L 48 26 L 46 25 L 45 23 L 43 23 L 42 21 Z" fill="url(#world-dots)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.15" />
                  <path d="M 44 26 L 48 25 L 52 26 L 55 28 L 56 31 L 58 34 L 59 37 L 57 41 L 56 45 L 54 49 L 52 52 L 51 52 L 50 49 L 49 46 L 48 43 L 46 40 L 44 38 L 42 36 L 41 33 L 41 30 L 43 28 Z" fill="url(#world-dots)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.15" />
                  <path d="M 78 44 L 82 43 L 85 45 L 86 48 L 85 51 L 82 53 L 79 52 L 77 50 L 76 47 Z" fill="url(#world-dots)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.15" />
                </svg>
                {/* Layer 2: Interactive Region Hover SVG — fillOpacity near-zero so interior is hit-testable */}
                <svg
                  viewBox="0 0 100 60"
                  className="absolute inset-0 h-full w-full select-none"
                  style={{ pointerEvents: "auto", zIndex: 3 }}
                  preserveAspectRatio="none"
                >
                  {MAP_REGIONS.map(region => {
                    const isHovered = hoveredRegionId === region.id;
                    return (
                      <path
                        key={region.id}
                        d={region.path}
                        fill={isHovered ? 'rgba(0,229,255,0.1)' : 'rgba(0,229,255,0.001)'}
                        stroke={isHovered ? 'rgba(0,229,255,0.65)' : 'none'}
                        strokeWidth={isHovered ? 1.2 : 0}
                        style={{
                          transition: 'fill 0.2s ease, stroke 0.2s ease',
                          cursor: 'pointer',
                          pointerEvents: 'all',
                          filter: isHovered ? 'drop-shadow(0 0 4px rgba(0,229,255,0.35))' : 'none',
                        }}
                        onMouseEnter={() => handleRegionMouseEnter(region.id)}
                        onMouseLeave={handleRegionMouseLeave}
                        onClick={(e) => handleRegionTap(region.id, e)}
                      />
                    );
                  })}
                </svg>



                {/* Layer 3: Gridlines Background */}
                <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />

                {/* LOADING STATE COVER */}
                {isLoading && (
                  <div className="absolute inset-0 z-40 bg-black/75 backdrop-blur-md flex flex-col items-center justify-center gap-3">
                    <Loader2 className="h-10 w-10 text-[#00E5FF] animate-spin" />
                    <div className="text-xs font-mono tracking-widest text-white/70 uppercase animate-pulse">
                      Syncing threat intelligence arrays...
                    </div>
                  </div>
                )}

                {/* ERROR STATE COVER */}
                {error && (
                  <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-lg flex flex-col items-center justify-center gap-4 px-6 text-center">
                    <div className="h-12 w-12 rounded-full bg-[#FF4D6D]/10 border border-[#FF4D6D]/20 flex items-center justify-center text-[#FF4D6D]">
                      <AlertTriangle className="h-6 w-6 animate-bounce" />
                    </div>
                    <div className="max-w-md">
                      <h5 className="text-sm font-semibold text-white font-mono uppercase tracking-wider">Feed Handshake Timeout</h5>
                      <p className="mt-2 text-xs text-white/60 font-mono leading-relaxed">{error}</p>
                    </div>
                    <button
                      onClick={clearSimulatedError}
                      className="mt-2 inline-flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-4 py-2 text-xs font-mono text-[#00FFC8] hover:bg-white/10 transition-all duration-300 ease-out cursor-pointer active:scale-95"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Reconnect Feed</span>
                    </button>
                  </div>
                )}

                {/* EMPTY STATE */}
                {!isLoading && !error && activeThreats.length === 0 && (
                  <>
                    <svg viewBox="0 0 1000 500" className="absolute inset-0 h-full w-full pointer-events-none opacity-30">
                      <circle cx="500" cy="250" r="100" stroke="#00E5FF" strokeWidth="0.5" strokeOpacity="0.15" fill="none" />
                      <circle cx="500" cy="250" r="200" stroke="#00E5FF" strokeWidth="0.5" strokeOpacity="0.1" fill="none" />
                      <line x1="500" y1="250" x2="850" y2="120" stroke="#00E5FF" strokeWidth="1" strokeOpacity="0.4" className="animate-rotate-slow" style={{ transformOrigin: "500px 250px", animationDuration: "12s" }} />
                    </svg>
                    <div className="absolute z-20 flex flex-col items-center justify-center gap-2.5 pointer-events-none">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#00FFC8]/10 border border-[#00FFC8]/20">
                        <ShieldCheck className="h-3 w-3 text-[#00FFC8] animate-pulse" />
                      </div>
                      <div className="text-center px-6">
                        <div className="text-xs font-mono text-[#00FFC8] uppercase tracking-widest font-semibold">
                          Security Perimeter Cleared
                        </div>
                        <div className="text-[9px] font-mono text-white/40 mt-1">
                          No active anomalies match selection filters. Scanning...
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Heatmap Overlay */}
                {!error && isTabActive.current && (
                  <svg viewBox="0 0 100 60" className="absolute inset-0 h-full w-full pointer-events-none select-none" preserveAspectRatio="none">
                    <defs>
                      <radialGradient id="heat-crit" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FF4D6D" stopOpacity="0.5" />
                        <stop offset="60%" stopColor="#FF4D6D" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#FF4D6D" stopOpacity="0" />
                      </radialGradient>
                      <radialGradient id="heat-high" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FF9F43" stopOpacity="0.5" />
                        <stop offset="60%" stopColor="#FF9F43" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#FF9F43" stopOpacity="0" />
                      </radialGradient>
                      <radialGradient id="heat-med" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.5" />
                        <stop offset="60%" stopColor="#00E5FF" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#00E5FF" stopOpacity="0" />
                      </radialGradient>
                      <radialGradient id="heat-low" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#00FFC8" stopOpacity="0.5" />
                        <stop offset="60%" stopColor="#00FFC8" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#00FFC8" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    {locationIntensities.map((loc, idx) => {
                      const gradId = loc.severity === "crit" ? "heat-crit" :
                                     loc.severity === "high" ? "heat-high" :
                                     loc.severity === "med" ? "heat-med" : "heat-low";
                      const radius = Math.min(16, 2.5 + Math.sqrt(loc.weight) * 1.4);
                      return (
                        <circle key={`heat-${idx}`} cx={loc.x} cy={loc.y} r={radius} fill={`url(#${gradId})`} />
                      );
                    })}
                  </svg>
                )}

                {/* Attack Arcs, Particles & Markers */}
                {!error && isTabActive.current && (
                  <>
                    <svg
                      viewBox="0 0 100 60"
                      className="absolute inset-0 h-full w-full select-none"
                      style={{ pointerEvents: "auto" }}
                      preserveAspectRatio="none"
                    >
                      {activeThreats.slice(0, 15).map((threat) => (
                        <g key={`group-${threat.id}`}>
                          <AttackArc
                            threat={threat}
                            selected={selectedThreat?.id === threat.id}
                            dimmed={hasSelection && selectedThreat?.id !== threat.id}
                          />
                          <AttackParticle
                            threat={threat}
                            onClick={selectThreat}
                            selected={selectedThreat?.id === threat.id}
                            dimmed={hasSelection && selectedThreat?.id !== threat.id}
                          />
                        </g>
                      ))}
                    </svg>

                    {/* Pulse Interactive Nodes */}
                    {activeThreats.slice(0, 15).map((threat) => (
                      <PulseMarker
                        key={`marker-${threat.id}`}
                        threat={threat}
                        onClick={selectThreat}
                      />
                    ))}

                    {/* Operational HUD */}
                    <MapHUD threats={filteredThreats} />

                    {/* Threat Detail Popup */}
                    {selectedThreat && (
                      <ThreatPopup threat={selectedThreat} onClose={clearSelection} />
                    )}
                  </>
                )}

                {/* Heatmap Legend */}
                {!error && (
                  <div className="absolute bottom-4 left-4 z-20 font-mono text-[8px] bg-black/75 border border-white/5 p-2 rounded-lg flex flex-col gap-1 text-white/50 select-none">
                    <div className="font-bold text-white/70 uppercase text-[9px] border-b border-white/10 pb-1 mb-1">Heat Density</div>
                    <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#FF4D6D]" /><span>Critical Severity</span></div>
                    <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#FF9F43]" /><span>High Risk</span></div>
                    <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#00E5FF]" /><span>Medium Probes</span></div>
                    <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#00FFC8]" /><span>Low Anomaly</span></div>
                  </div>
                )}

                {/* Region Intelligence Tooltip */}
                {hoveredRegionId && (() => {
                  const region = MAP_REGIONS.find(r => r.id === hoveredRegionId);
                  return (
                    <RegionTooltip
                      regionName={hoveredRegionId}
                      regionCountries={region?.countries ?? []}
                      x={tooltipPos.x}
                      y={tooltipPos.y}
                      containerRef={mapContainerRef}
                      threats={activeThreats}
                    />
                  );
                })()}

              </div>

              {/* Footer stats bar */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-2 text-[11px] text-white/40">
                <div className="flex items-center gap-3">
                  <span className={`flex h-2 w-2 rounded-full ${error ? "bg-[#FF4D6D]" : activeThreats.length === 0 ? "bg-[#00FFC8] animate-pulse" : "bg-[#FF9F43] animate-pulse"}`} />
                  <span className="font-mono">
                    {error
                      ? "SYSTEM ALERT // INTELLIGENCE INLETS DISCONNECTED"
                      : activeThreats.length === 0
                        ? "STATUS NORMAL // SENSORS AGGREGATING QUIET FLUIDITY"
                        : `OPERATIONS ONLINE // ${activeThreats.length} FILTERED ACTIVE ANOMALIES`}
                  </span>
                </div>
                
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setShowDebug(!showDebug)}
                    className="text-[10px] font-mono text-white/30 hover:text-white/70 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {showDebug ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    <span>{showDebug ? "Hide Controls" : "Show Demo HUD"}</span>
                  </button>
                  <span className="font-mono hidden sm:inline">asi-map · sensors: 4,812</span>
                </div>
              </div>

              {/* Demo Controls */}
              {showDebug && (
                <div className="mt-4 border-t border-white/5 pt-4 flex flex-wrap gap-2.5 items-center justify-center z-50 relative">
                  <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest mr-2">Demo Controls:</span>
                  <button
                    onClick={clearSimulatedError}
                    className="bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] px-2.5 py-1.5 rounded-lg font-mono text-[9px] hover:bg-[#00E5FF]/20 transition-all duration-300 ease-out cursor-pointer active:scale-95"
                  >
                    Trigger Loading State
                  </button>
                  <button
                    onClick={triggerSimulatedError}
                    className="bg-[#FF4D6D]/10 border border-[#FF4D6D]/30 text-[#FF4D6D] px-2.5 py-1.5 rounded-lg font-mono text-[9px] hover:bg-[#FF4D6D]/20 transition-all duration-300 ease-out cursor-pointer active:scale-95"
                  >
                    Trigger Error state
                  </button>
                  <button
                    onClick={triggerEmptyState}
                    className="bg-[#00FFC8]/10 border border-[#00FFC8]/30 text-[#00FFC8] px-2.5 py-1.5 rounded-lg font-mono text-[9px] hover:bg-[#00FFC8]/20 transition-all duration-300 ease-out cursor-pointer active:scale-95"
                  >
                    Trigger Empty State
                  </button>
                </div>
              )}
            </div>

            {/* Live Intrusion Stream Panel */}
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl shadow-[0_20px_50px_-20px_rgba(0,229,255,0.15)] flex flex-col h-[400px] lg:h-[480px]">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3 mb-4 shrink-0">
                <Activity className="h-4 w-4 text-[#FF4D6D] animate-pulse" />
                <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wider">Live Intrusion Vector Stream</h4>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-white/10">
                {filteredThreats.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center font-mono text-white/35 text-[10px]">
                    No dynamic intrusion telemetry matches filters.
                  </div>
                ) : (
                  [...filteredThreats].reverse().map((threat) => {
                    const severityBadge = sevColor[threat.severity] || "text-white/50 border-white/10 bg-white/5";
                    
                    return (
                      <div
                        key={`stream-${threat.id}`}
                        onClick={() => selectThreat(threat)}
                        className={`group border border-white/5 rounded-xl p-3 bg-white/[0.01] hover:bg-white/[0.04] transition-all duration-200 cursor-pointer text-[10px] leading-relaxed relative flex flex-col gap-1.5 ${
                          selectedThreat?.id === threat.id ? "border-[#00E5FF]/40 bg-[#00E5FF]/5 shadow-[0_0_10px_rgba(0,229,255,0.05)]" : ""
                        }`}
                        role="button"
                        aria-label={`View threat: ${threat.category} from ${threat.sourceCountry} to ${threat.targetCountry}`}
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") selectThreat(threat); }}
                      >
                        <div className="flex justify-between items-center text-[8.5px] font-mono">
                          <span className="text-[#00E5FF] font-semibold">{threat.time}</span>
                          <div className="flex gap-1.5 items-center">
                            <span className={`px-1.5 py-0.5 rounded border text-[7.5px] font-bold ${
                              threat.sourceType === "external" ? "border-[#00FFC8]/30 text-[#00FFC8] bg-[#00FFC8]/5" :
                              threat.sourceType === "persisted" ? "border-[#6C63FF]/30 text-[#6C63FF] bg-[#6C63FF]/5" :
                              "border-white/10 text-white/40 bg-white/5"
                            }`}>
                              {threat.sourceType ? threat.sourceType.toUpperCase() : "SIMULATED"}
                            </span>
                            <span className={`h-1.5 w-1.5 rounded-full ${threat.status === "Active" ? "bg-[#FF9F43] animate-pulse" : "bg-white/20"}`} />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 font-bold text-white text-[10.5px]">
                          <span className="truncate">{threat.sourceCountry}</span>
                          <span className="text-white/30 font-normal">→</span>
                          <span className="truncate text-[#00E5FF]">{threat.targetCountry}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[8.5px] text-white/50 border-t border-white/5 pt-2">
                          <div>
                            <span className="text-white/30 block text-[7.5px]">VECTOR TYPE</span>
                            <span className="text-white font-medium">{threat.category}</span>
                          </div>
                          <div>
                            <span className="text-white/30 block text-[7.5px]">SECTOR TARGET</span>
                            <span className="text-white font-medium truncate block max-w-full">{threat.sector || "Infrastructure"}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-1 text-[8px] font-mono">
                          <span className="text-white/30">SEVERITY INDEX:</span>
                          <span className={`px-1.5 py-0.5 rounded-md border font-extrabold ${severityBadge}`}>
                            {threat.severity.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

        </div>
      </section>
    </>
  );
}
