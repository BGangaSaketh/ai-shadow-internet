import React, { useRef, useEffect, useState } from "react";

interface Hotspot {
  name: string;
  lat: number;
  lon: number;
  country: string;
  intensity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  type: string;
  threatActor?: string;
}

interface AttackArc {
  from: string;
  to: string;
  color: string;
  pulsePhase: number;
}

const HOTSPOTS: Hotspot[] = [
  { name: "Washington DC", lat: 38.9072, lon: -77.0369, country: "USA", intensity: "HIGH", type: "Target Enclave", threatActor: "Coordinated APT Botnets" },
  { name: "London", lat: 51.5074, lon: -0.1278, country: "GBR", intensity: "MEDIUM", type: "Gateway Probe", threatActor: "Phishing Infrastructure" },
  { name: "Moscow", lat: 55.7558, lon: 37.6173, country: "RUS", intensity: "CRITICAL", type: "Threat Origin", threatActor: "APT-441 Cyber Enclave" },
  { name: "Beijing", lat: 39.9042, lon: 116.4074, country: "CHN", intensity: "HIGH", type: "Threat Origin", threatActor: "Titan Horizon Campaigns" },
  { name: "Tokyo", lat: 35.6762, lon: 139.6503, country: "JPN", intensity: "MEDIUM", type: "Target Node", threatActor: "IP Harvesting Attacks" },
  { name: "Sydney", lat: -33.8688, lon: 151.2093, country: "AUS", intensity: "LOW", type: "Edge Probe", threatActor: "System Scanning Activity" },
  { name: "Frankfurt", lat: 50.1109, lon: 8.6821, country: "DEU", intensity: "HIGH", type: "Malware Server", threatActor: "Ransomware Distribution" },
  { name: "São Paulo", lat: -23.5505, lon: -46.6333, country: "BRA", intensity: "MEDIUM", type: "Harvesting Gateway", threatActor: "Banking Trojan Nodes" }
];

const ARCS: AttackArc[] = [
  { from: "Moscow", to: "Washington DC", color: "#FF4D6D", pulsePhase: 0 },
  { from: "Beijing", to: "Tokyo", color: "#6C63FF", pulsePhase: 0.25 },
  { from: "Frankfurt", to: "London", color: "#00E5FF", pulsePhase: 0.5 },
  { from: "Moscow", to: "London", color: "#FF4D6D", pulsePhase: 0.75 },
  { from: "Washington DC", to: "São Paulo", color: "#00FFC8", pulsePhase: 0.1 }
];

export default function ThreatGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [hoveredNode, setHoveredNode] = useState<(Hotspot & { screenX: number; screenY: number }) | null>(null);
  
  // 3D rotation angles
  const rotationY = useRef(0.8);
  const rotationX = useRef(0.25);
  
  // Drag state refs
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  const isVisible = useRef(true);
  
  // Cache preferred motion
  const prefersReducedMotion = useRef(false);

  useEffect(() => {
    prefersReducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    
    // Intersection Observer to pause when not visible
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible.current = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let time = 0;
    
    const GLOBE_RADIUS = 160;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Coordinate projection function
    const project = (lat: number, lon: number, radius: number) => {
      const radLat = (lat * Math.PI) / 180;
      const radLon = (lon * Math.PI) / 180;

      // 3D Coordinates (Z points forward, Y is up, X is right)
      let x = radius * Math.cos(radLat) * Math.sin(radLon);
      let y = -radius * Math.sin(radLat);
      let z = radius * Math.cos(radLat) * Math.cos(radLon);

      // Pitch rotation (around X axis)
      const cosX = Math.cos(rotationX.current);
      const sinX = Math.sin(rotationX.current);
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;

      // Yaw rotation (around Y axis)
      const cosY = Math.cos(rotationY.current);
      const sinY = Math.sin(rotationY.current);
      const x2 = x * cosY + z1 * sinY;
      const z2 = -x * sinY + z1 * cosY;

      return {
        x: x2 + canvas.clientWidth / 2,
        y: y1 + canvas.clientHeight / 2,
        z: z2,
        rawX: x2,
        rawY: y1,
        rawZ: z2
      };
    };

    // Interpolation along a great-circle arc
    const getArcPoints = (from: Hotspot, to: Hotspot, fraction: number, maxArcHeight = 35) => {
      const latA = from.lat;
      const lonA = from.lon;
      const latB = to.lat;
      const lonB = to.lon;

      // Linear interpolation of spherical coordinates
      const currentLat = latA + (latB - latA) * fraction;
      const currentLon = lonA + (lonB - lonA) * fraction;

      // Make the arc lift up above the sphere surface in the middle
      const height = maxArcHeight * Math.sin(fraction * Math.PI);
      
      return project(currentLat, currentLon, GLOBE_RADIUS + height);
    };

    // Main Draw loop
    const render = () => {
      if (!isVisible.current) {
        animationId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      
      // Dynamic auto rotation
      if (!isDragging.current && !prefersReducedMotion.current) {
        rotationY.current += 0.0025;
      }

      time += 0.005;

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const cx = width / 2;
      const cy = height / 2;

      // Draw background atmospheric glow
      const atmosphereGlow = ctx.createRadialGradient(cx, cy, GLOBE_RADIUS * 0.8, cx, cy, GLOBE_RADIUS * 1.3);
      atmosphereGlow.addColorStop(0, "rgba(0, 229, 255, 0.03)");
      atmosphereGlow.addColorStop(0.6, "rgba(108, 99, 255, 0.02)");
      atmosphereGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = atmosphereGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, GLOBE_RADIUS * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Draw Globe Outer boundary circle
      ctx.strokeStyle = "rgba(0, 229, 255, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, GLOBE_RADIUS, 0, Math.PI * 2);
      ctx.stroke();

      // Render 3D Grid Lines (Latitude/Longitude)
      // Longitude lines (meridians)
      ctx.lineWidth = 0.8;
      for (let m = 0; m < 12; m++) {
        const lon = -180 + (m * 360) / 12;
        ctx.beginPath();
        for (let lat = -90; lat <= 90; lat += 5) {
          const pt = project(lat, lon, GLOBE_RADIUS);
          // Only draw solid if front facing, draw dashed/light if back facing
          if (lat === -90) {
            ctx.moveTo(pt.x, pt.y);
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.strokeStyle = "rgba(0, 229, 255, 0.06)";
        ctx.stroke();
      }

      // Latitude lines (parallels)
      for (let p = 1; p < 8; p++) {
        const lat = -90 + (p * 180) / 8;
        ctx.beginPath();
        for (let lon = -180; lon <= 180; lon += 5) {
          const pt = project(lat, lon, GLOBE_RADIUS);
          if (lon === -180) {
            ctx.moveTo(pt.x, pt.y);
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.strokeStyle = "rgba(108, 99, 255, 0.06)";
        ctx.stroke();
      }

      // Draw attack arcs & animated comets (draw back-facing arcs first with lower opacity)
      const renderArc = (arc: AttackArc, drawFrontOnly: boolean) => {
        const fromNode = HOTSPOTS.find(h => h.name === arc.from);
        const toNode = HOTSPOTS.find(h => h.name === arc.to);
        if (!fromNode || !toNode) return;

        const pathPoints: { x: number; y: number; z: number }[] = [];
        const steps = 30;
        let isFront = false;

        for (let i = 0; i <= steps; i++) {
          const pt = getArcPoints(fromNode, toNode, i / steps);
          pathPoints.push(pt);
          if (pt.z > 0) isFront = true;
        }

        // Skip if we are drawing front only but it's back, or drawing back but it's front
        if (drawFrontOnly && !isFront) return;
        if (!drawFrontOnly && isFront) return;

        // Draw Arc line
        ctx.beginPath();
        ctx.moveTo(pathPoints[0].x, pathPoints[0].y);
        for (let i = 1; i < pathPoints.length; i++) {
          ctx.lineTo(pathPoints[i].x, pathPoints[i].y);
        }
        
        ctx.strokeStyle = arc.color;
        ctx.globalAlpha = isFront ? 0.35 : 0.08;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1.0; // reset

        // Draw Flowing Particle (Comet)
        if (!prefersReducedMotion.current) {
          const particleT = (time + arc.pulsePhase) % 1;
          const index = Math.floor(particleT * steps);
          const pPt = pathPoints[index];
          
          if (pPt && (pPt.z > 0 || !drawFrontOnly)) {
            const size = pPt.z > 0 ? 3.5 : 1.5;
            ctx.fillStyle = arc.color;
            ctx.shadowColor = arc.color;
            ctx.shadowBlur = pPt.z > 0 ? 8 : 0;
            ctx.beginPath();
            ctx.arc(pPt.x, pPt.y, size, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0; // reset
          }
        }
      };

      // Draw back-facing arcs
      ARCS.forEach(arc => renderArc(arc, false));

      // Draw hotspot nodes
      let currentHovered: (Hotspot & { screenX: number; screenY: number }) | null = null;
      
      HOTSPOTS.forEach(node => {
        const pt = project(node.lat, node.lon, GLOBE_RADIUS);
        
        // Z-Index check: draw only if on front side
        if (pt.z > 0) {
          const isNodeHovered = hoveredNode?.name === node.name;
          
          // Outer pulse radius
          const pulseIntensity = Math.sin(time * 8 + node.lat) * 3 + 6;
          
          let color = "#00FFC8"; // Low/Medium
          if (node.intensity === "CRITICAL") color = "#FF4D6D";
          else if (node.intensity === "HIGH") color = "#FF9F43";
          
          ctx.shadowColor = color;
          ctx.shadowBlur = isNodeHovered ? 15 : 6;
          
          // Pulse halo
          ctx.fillStyle = color;
          ctx.globalAlpha = isNodeHovered ? 0.25 : 0.12;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pulseIntensity, 0, Math.PI * 2);
          ctx.fill();

          // Core node
          ctx.globalAlpha = 1.0;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isNodeHovered ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.shadowBlur = 0; // reset

          // If mouse is near node, set hovered node details
          if (hoveredNode && hoveredNode.name === node.name) {
            currentHovered = {
              ...node,
              screenX: pt.x,
              screenY: pt.y
            };
          }
        }
      });

      // Draw front-facing arcs on top of hotspots
      ARCS.forEach(arc => renderArc(arc, true));

      // Synchronize hovered node screen position
      if (currentHovered) {
        setHoveredNode(currentHovered);
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationId);
    };
  }, [hoveredNode]);

  // Handle Drag / Rotate interactions
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    previousMousePosition.current = {
      x: e.clientX,
      y: e.clientY
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    // Mouse coordinates relative to canvas
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (isDragging.current) {
      const deltaX = e.clientX - previousMousePosition.current.x;
      const deltaY = e.clientY - previousMousePosition.current.y;

      // Adjust rotation speed
      rotationY.current += deltaX * 0.005;
      rotationX.current = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, rotationX.current + deltaY * 0.005));

      previousMousePosition.current = {
        x: e.clientX,
        y: e.clientY
      };
      
      // Clear tooltips on drag
      setHoveredNode(null);
    } else {
      // Proximity check for node hover tooltip
      let foundNode = false;
      const dpr = window.devicePixelRatio || 1;
      
      // Check each hotspot projection distance
      for (const node of HOTSPOTS) {
        // Redefine basic project math inside handler to locate node
        const radLat = (node.lat * Math.PI) / 180;
        const radLon = (node.lon * Math.PI) / 180;
        const R = 160;
        
        let x = R * Math.cos(radLat) * Math.sin(radLon);
        let y = -R * Math.sin(radLat);
        let z = R * Math.cos(radLat) * Math.cos(radLon);

        const cosX = Math.cos(rotationX.current);
        const sinX = Math.sin(rotationX.current);
        const y1 = y * cosX - z * sinX;
        const z1 = y * sinX + z * cosX;

        const cosY = Math.cos(rotationY.current);
        const sinY = Math.sin(rotationY.current);
        const x2 = x * cosY + z1 * sinY;
        const z2 = -x * sinY + z1 * cosY;

        const screenX = x2 + rect.width / 2;
        const screenY = y1 + rect.height / 2;

        if (z2 > 0) { // must be on front face
          const dist = Math.hypot(mouseX - screenX, mouseY - screenY);
          if (dist < 12) {
            setHoveredNode({
              ...node,
              screenX,
              screenY
            });
            foundNode = true;
            break;
          }
        }
      }

      if (!foundNode) {
        setHoveredNode(null);
      }
    }
  };

  const handleMouseUpOrLeave = () => {
    isDragging.current = false;
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full aspect-square max-w-[420px] max-h-[85vw] mx-auto select-none"
    >
      {/* Visual background glow elements matching command center theme */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#00E5FF]/10 via-transparent to-[#6C63FF]/10 blur-3xl pointer-events-none" />
      
      {/* Atmosphere scanner overlay ring */}
      <div className="absolute inset-2 rounded-full border border-dashed border-[#00E5FF]/10 animate-[spin_120s_linear_infinite] pointer-events-none" />
      <div className="absolute inset-6 rounded-full border border-[#6C63FF]/5 animate-[spin_80s_linear_infinite_reverse] pointer-events-none" />

      {/* Main Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        className="w-full h-full cursor-grab active:cursor-grabbing block relative z-10"
      />

      {/* Premium glassmorphic tooltip card for threat nodes */}
      {hoveredNode && (
        <div 
          className="absolute z-20 pointer-events-none font-mono text-[9px] bg-black/85 border border-[#00E5FF]/30 p-3 rounded-xl backdrop-blur-md shadow-[0_10px_25px_-5px_rgba(0,229,255,0.3)] min-w-[170px] flex flex-col gap-1 transition-all duration-150 animate-in fade-in"
          style={{
            left: `${hoveredNode.screenX}px`,
            top: `${hoveredNode.screenY - 10}px`,
            transform: "translate(-50%, -100%)",
            marginTop: "-12px"
          }}
        >
          {/* Cyber pointer line */}
          <div className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-black" />
          <div className="absolute bottom-[-7px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-[#00E5FF]/30 z-[-1]" />

          <div className="flex justify-between items-center pb-1 border-b border-white/10 mb-1.5">
            <span className="font-bold text-white tracking-wider uppercase">{hoveredNode.name}</span>
            <span className="text-white/40">{hoveredNode.country}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-white/40">NODE STATUS:</span>
            <span className="text-white font-semibold">{hoveredNode.type}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-white/40">THREAT SCALE:</span>
            <span className={`font-bold ${
              hoveredNode.intensity === "CRITICAL" ? "text-[#FF4D6D]" : 
              hoveredNode.intensity === "HIGH" ? "text-[#FF9F43]" : "text-[#00FFC8]"
            }`}>{hoveredNode.intensity}</span>
          </div>

          {hoveredNode.threatActor && (
            <div className="mt-1 pt-1.5 border-t border-white/5 flex flex-col gap-0.5 text-left">
              <span className="text-[7.5px] text-[#00E5FF] tracking-wider uppercase font-bold">MONITORED CAMPAIGN</span>
              <span className="text-white/80 leading-snug">{hoveredNode.threatActor}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
