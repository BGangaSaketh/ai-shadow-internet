import React from "react";

interface LogoProps {
  variant?: "full" | "symbol" | "monochrome" | "favicon";
  className?: string;
  size?: number;
}

export function Logo({ variant = "full", className = "", size }: LogoProps) {
  // Determine width and height depending on the variant and optional size override
  const defaultSize = variant === "favicon" ? 16 : variant === "symbol" ? 32 : 32;
  const widthHeight = size || defaultSize;

  const renderSymbol = (isMonochrome = false) => {
    const primary = isMonochrome ? "currentColor" : "#00E5FF";
    const secondary = isMonochrome ? "currentColor" : "#6C63FF";
    const threatColor = isMonochrome ? "currentColor" : "#FF4D6D";

    return (
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full select-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Glowing gradients */}
          <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
        </defs>

        {/* Global threat monitoring radar rings (background) */}
        <circle cx="50" cy="50" r="42" stroke={primary} strokeOpacity="0.15" strokeDasharray="3 3" />
        <circle cx="50" cy="50" r="30" stroke={secondary} strokeOpacity="0.1" />

        {/* Shield Border (Cybersecurity Intelligence) */}
        <path
          d="M50 12 L82 24 V52 C82 72 68 84 50 88 C32 84 18 72 18 52 V24 L50 12 Z"
          stroke="url(#shieldGrad)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]"
        />

        {/* Hidden digital exposure / Scanner Line (Glitch/Radar effect) */}
        <path
          d="M22 42 H78"
          stroke={primary}
          strokeWidth="1.5"
          strokeOpacity="0.4"
          strokeDasharray="2 2"
        />
        <path
          d="M20 45 H80"
          stroke={primary}
          strokeWidth="2"
          strokeOpacity="0.8"
          className="animate-[pulse_1.5s_infinite]"
        />

        {/* Neural Network Nodes (Artificial Intelligence) */}
        {/* Node connections */}
        <line x1="50" y1="30" x2="35" y2="48" stroke={primary} strokeOpacity="0.4" strokeWidth="1.5" />
        <line x1="50" y1="30" x2="65" y2="48" stroke={primary} strokeOpacity="0.4" strokeWidth="1.5" />
        <line x1="35" y1="48" x2="50" y2="66" stroke={secondary} strokeOpacity="0.4" strokeWidth="1.5" />
        <line x1="65" y1="48" x2="50" y2="66" stroke={secondary} strokeOpacity="0.4" strokeWidth="1.5" />
        <line x1="35" y1="48" x2="65" y2="48" stroke={secondary} strokeOpacity="0.2" strokeWidth="1.2" />
        <line x1="50" y1="30" x2="50" y2="66" stroke={primary} strokeOpacity="0.3" strokeWidth="1" strokeDasharray="2 2" />

        {/* Center Target node (pulsing threat monitoring) */}
        <circle cx="50" cy="48" r="6" stroke={threatColor} strokeWidth="1.5" strokeOpacity="0.7" />
        <circle cx="50" cy="48" r="2" fill={threatColor} />

        {/* Outer nodes */}
        <circle cx="50" cy="30" r="3.5" fill={primary} className="drop-shadow-[0_0_4px_rgba(0,229,255,0.8)]" />
        <circle cx="35" cy="48" r="4.5" fill={secondary} />
        <circle cx="65" cy="48" r="4.5" fill={secondary} />
        <circle cx="50" cy="66" r="3.5" fill={primary} />
      </svg>
    );
  };

  if (variant === "favicon") {
    return (
      <div className={`inline-flex items-center justify-center shrink-0 ${className}`} style={{ width: widthHeight, height: widthHeight }}>
        {renderSymbol()}
      </div>
    );
  }

  if (variant === "symbol") {
    return (
      <div className={`relative inline-flex items-center justify-center shrink-0 rounded-lg bg-black/35 border border-white/10 shadow-[0_0_20px_rgba(0,229,255,0.2)] ${className}`} style={{ width: widthHeight, height: widthHeight }}>
        {renderSymbol()}
      </div>
    );
  }

  if (variant === "monochrome") {
    return (
      <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`} style={{ width: widthHeight, height: widthHeight }}>
        {renderSymbol(true)}
      </div>
    );
  }

  // Default 'full' logo: symbol + brand text
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative inline-flex items-center justify-center shrink-0 rounded-lg bg-black/35 border border-white/10 shadow-[0_0_20px_rgba(0,229,255,0.2)]" style={{ width: widthHeight, height: widthHeight }}>
        {renderSymbol()}
      </div>
      <div className="flex flex-col leading-none text-left">
        <span className="text-sm font-bold tracking-tight text-white uppercase font-sans">
          AI Shadow
        </span>
        <span className="text-[9px] font-mono text-[#00E5FF]/80 tracking-[0.18em] mt-0.5">
          INTERNET
        </span>
      </div>
    </div>
  );
}
