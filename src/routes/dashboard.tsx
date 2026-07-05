// src/routes/dashboard.tsx

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import React, { useState, useEffect } from "react";
import { Brain, Activity, FileText, Radio, Network, LogOut, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Import tabs
import ThreatMap from "@/components/ThreatMap/ThreatMap";
import { ThreatFeedSection } from "@/components/ThreatFeed/ThreatFeedSection";
import { AnalyticsTab } from "@/components/dashboard/AnalyticsTab";
import { CopilotTab } from "@/components/dashboard/CopilotTab";
import { RiskScoreTab } from "@/components/dashboard/RiskScoreTab";
import { ReportsTab } from "@/components/dashboard/ReportsTab";
import { PresentationControls } from "@/components/dashboard/PresentationControls";
import { useDashboardStore } from "@/core/store/dashboardStore";
import { OverviewCards } from "@/components/dashboard/OverviewCards/OverviewCards";
import { BootSequence } from "@/components/BootSequence";
import { NotificationCenter } from "@/components/NotificationCenter";
import { VoiceControlButton } from "@/components/VoiceControl";
import { speechManager } from "@/core/speech";
import { useAuthStore } from "@/core/store/authStore";
import { Logo } from "@/components/ui/Logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

const BOOT_SESSION_KEY = "cyber_hack_booted";

function DashboardConsole() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signOut } = useAuthStore();
  const [activeTab, setActiveTab] = useState<"cc" | "analytics" | "copilot" | "risk" | "reports">("cc");
  const threats = useDashboardStore((state) => state.threat.threats);
  const activeThreats = threats.filter((t) => t.status === "Active");
  const isDemoUser = user?.id?.startsWith("demo-") ?? false;

  // Client side mount check
  const [mounted, setMounted] = useState(false);
  // Boot sequence gating — only once per session
  const [bootDone, setBootDone] = useState(false);

  useEffect(() => {
    setMounted(true);
    const alreadyBooted = sessionStorage.getItem(BOOT_SESSION_KEY) === "true";
    if (alreadyBooted) {
      setBootDone(true);
    }
  }, []);

  // Protected route checking
  useEffect(() => {
    if (mounted && !authLoading && !user) {
      navigate({ to: "/signin" });
    }
  }, [user, authLoading, mounted, navigate]);

  const handleBootComplete = () => {
    sessionStorage.setItem(BOOT_SESSION_KEY, "true");
    setBootDone(true);
    // Mission Commander announces dashboard is live
    setTimeout(() => {
      speechManager.speak({ eventType: "boot_complete" });
    }, 800);
  };

  if (!mounted || authLoading || (!user && !authLoading)) {
    return (
      <div className="min-h-screen bg-[#05070A] flex flex-col items-center justify-center font-mono text-xs text-white/50 gap-3">
        <LoaderComponent />
      </div>
    );
  }

  if (!bootDone) {
    return <BootSequence onComplete={handleBootComplete} />;
  }

  const tabs = [
    { id: "cc", label: "Command Center", icon: Radio },
    { id: "analytics", label: "Analytics Suite", icon: Activity },
    { id: "copilot", label: "AI Copilot", icon: Brain },
    { id: "risk", label: "Organization Risk", icon: Network },
    { id: "reports", label: "Threat Intelligence", icon: FileText },
  ] as const;

  // Initials for avatar fallback
  const userInitials = profile?.full_name
    ? profile.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "OP";

  return (
    <div className="relative min-h-screen bg-[#05070A] text-[#F5F7FA] font-mono select-none overflow-x-hidden">
      
      {/* Dynamic Background Matrix Grid */}
      <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none z-0" />

      {/* Demo Mode Notification Banner */}
      {isDemoUser && (
        <div className="sticky top-0 z-50 w-full flex items-center justify-center gap-2.5 bg-[#6C63FF]/90 backdrop-blur-sm text-white text-[10px] font-mono uppercase tracking-widest py-1.5 border-b border-[#6C63FF]">
          <Zap className="h-3 w-3 animate-pulse" />
          DEMONSTRATION MODE — Data is synthetic · Not live operational intelligence
          <Zap className="h-3 w-3 animate-pulse" />
        </div>
      )}

      {/* Header bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/40 backdrop-blur-xl shrink-0">
        <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <Logo variant="full" />
          </Link>

          <div className="flex items-center gap-4 sm:gap-6">
            {/* Live status feed */}
            <div className="hidden lg:flex items-center gap-4 text-[10px] text-white/40">
              <span className="flex items-center gap-1.5 text-[#00FFC8] font-bold">
                <span className="h-2 w-2 rounded-full bg-[#00FFC8] animate-pulse" />
                {activeThreats.length} ACTIVE ANOMALIES
              </span>
              <span className="h-4 w-px bg-white/10" />
              <span>STATION: OP-CENTRAL</span>
            </div>

            {/* Mission Commander Voice Control */}
            <VoiceControlButton />

            {/* Notification Center Bell */}
            <NotificationCenter />

            {/* User Profile Dropdown */}
            {profile && (
              <div className="flex items-center gap-3 border-l border-white/10 pl-4 h-8">
                <div className="hidden md:flex flex-col text-right leading-none select-none">
                  <span className="text-[10px] font-bold text-white uppercase tracking-tight">{profile.full_name}</span>
                  <span className="text-[8px] font-mono text-[#00E5FF] uppercase tracking-widest mt-0.5">
                    {profile.role} · {profile.organization_name}
                  </span>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] transition-colors cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[#00E5FF]">
                      <Avatar className="h-7 w-7 rounded-md">
                        <AvatarFallback className="bg-gradient-to-br from-[#00E5FF] to-[#6C63FF] text-black font-extrabold text-xs rounded-md">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 border border-white/10 bg-black/95 text-white font-mono backdrop-blur-xl">
                    <div className="px-2 py-3 border-b border-white/5 text-xs flex flex-col gap-1 select-none">
                      <div className="text-[8px] text-white/40 uppercase tracking-widest">Operator Identity</div>
                      <div className="text-white font-bold">{profile.full_name}</div>
                      <div className="text-[9px] text-[#00E5FF] uppercase tracking-wider">{profile.role}</div>
                      <div className="text-[9px] text-white/50">{profile.organization_name}</div>
                      <div className="text-[9px] text-white/30 truncate">{user?.email}</div>
                    </div>
                    <DropdownMenuItem 
                      onClick={async () => {
                        await signOut();
                        navigate({ to: "/signin" });
                      }}
                      className="text-xs text-[#FF4D6D] focus:text-[#FF4D6D] focus:bg-[#FF4D6D]/10 cursor-pointer py-2.5 mt-1 border-t border-white/5"
                    >
                      <LogOut className="h-3.5 w-3.5 mr-2 shrink-0" />
                      <span>Disconnect Session</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Top Level Overview Cards */}
      <OverviewCards />

      {/* Main Console Workspace */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 py-8 flex flex-col lg:flex-row gap-8 min-h-[calc(100vh-140px)]">
        
        {/* Navigation Sidebar */}
        <aside className="w-full lg:w-60 shrink-0 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-black/45 p-4 space-y-1">
            <span className="text-[9px] text-white/30 uppercase tracking-wider px-3 pb-2 block border-b border-white/5 mb-2">Workspace Navigation</span>
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-3.5 rounded-xl text-left text-xs transition-all duration-300 ease-out cursor-pointer active:scale-[0.97] ${
                    isActive
                      ? "bg-gradient-to-r from-[#00E5FF]/10 to-[#6C63FF]/5 border border-[#00E5FF]/30 text-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.08)]"
                      : "border border-transparent text-white/60 hover:text-white hover:bg-white/[0.03]"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-[#00E5FF]" : "text-white/45"}`} />
                  <span className="font-semibold tracking-wide uppercase text-[10px]">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-white/5 bg-white/[0.01] p-4 text-[10px] leading-relaxed text-white/35">
            <span className="font-bold text-white/50 block mb-1">AUDIT LOGGING LOG4</span>
            All console events are logged under cryptographic hashes on local enclaves. Unauthorized actions trigger interface quarantines.
          </div>
        </aside>

        {/* Dynamic Workspace Container */}
        <section className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="h-full"
            >
              {activeTab === "cc" && (
                <div className="space-y-8">
                  {/* Visual operations segment */}
                  <div className="glass-card border border-white/10 p-2 overflow-hidden shadow-2xl relative">
                    <ThreatMap />
                  </div>
                  {/* Intel Stream Grid Section */}
                  <div>
                    <ThreatFeedSection />
                  </div>
                </div>
              )}

              {activeTab === "analytics" && <AnalyticsTab />}

              {activeTab === "copilot" && <CopilotTab />}

              {activeTab === "risk" && <RiskScoreTab />}

              {activeTab === "reports" && <ReportsTab />}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>

      {/* Persistent Floating Presentation Mode Sandbox Bar */}
      <footer className="sticky bottom-4 z-50 max-w-5xl mx-auto px-6 shrink-0 mt-8">
        <PresentationControls />
      </footer>
    </div>
  );
}

function LoaderComponent() {
  return (
    <>
      <div className="relative h-10 w-10 flex items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00E5FF] opacity-30" />
        <div className="h-6 w-6 rounded border-t-2 border-[#00E5FF] animate-spin" />
      </div>
      <div className="uppercase tracking-[0.2em] animate-pulse text-[9px] text-[#00E5FF] font-semibold mt-2">
        INITIALIZING SECURE LINK ARRAY...
      </div>
    </>
  );
}

export const Route = createFileRoute("/dashboard")({
  component: DashboardConsole,
});
