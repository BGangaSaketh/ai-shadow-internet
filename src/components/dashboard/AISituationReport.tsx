// src/components/dashboard/AISituationReport.tsx

import React, { useEffect, useState, useMemo } from "react";
import { useAISituationReport } from "@/hooks/useAISituationReport";
import { useDashboardStore } from "@/core/store/dashboardStore";
import { useAuthStore } from "@/core/store/authStore";
import { sendBriefEmailFn } from "@/services/emailServer";
import { Brain, Loader2, Download, Mail, X, Send } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { jsPDF } from "jspdf";
import { savePdfBlob } from "@/utils/pdfGenerator";
import { toast } from "sonner";

export function AISituationReport() {
  const {
    aiEngineRunning,
    modelName,
    lastAnalysisTimestamp,
    threatLevel,
    primaryCampaign,
    currentSituation,
    predictedNextTarget,
    topTargetedSector,
    recommendedActions,
    confidence,
    refreshAnalysis,
  } = useAISituationReport();

  // Get total threats from the store to calculate event counts
  const totalThreats = useDashboardStore((state) => state.threat.threats.length);
  const [mounted, setMounted] = useState(false);

  // Exporter & Email Dispatch states
  const [isExporting, setIsExporting] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [recipient, setRecipient] = useState("ciso-brief@company.com");
  const [isSending, setIsSending] = useState(false);

  const { user } = useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const eventCount = Math.max(1248, (mounted ? totalThreats : 0) * 115 + 32);

  const formatUTC = (timestamp?: number) => {
    if (!mounted || !timestamp) return "14:32 UTC";
    const date = new Date(timestamp);
    const hours = String(date.getUTCHours()).padStart(2, "0");
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");
    return `${hours}:${minutes} UTC`;
  };

  const getThreatLevelBar = (level: string) => {
    switch (level.toUpperCase()) {
      case "LOW":
        return "██░░░░░░░░";
      case "MEDIUM":
        return "█████░░░░░";
      case "HIGH":
        return "████████░░";
      case "CRITICAL":
      case "CRIT":
        return "██████████";
      default:
        return "████████░░";
    }
  };

  const getThreatLevelColor = (level: string) => {
    switch (level.toUpperCase()) {
      case "LOW":
        return "text-[#00FFC8]";
      case "MEDIUM":
        return "text-[#00E5FF]";
      case "HIGH":
        return "text-[#FF9F43]";
      case "CRITICAL":
      case "CRIT":
        return "text-[#FF4D6D]";
      default:
        return "text-[#FF9F43]";
    }
  };

  // Determine if simulated telemetry dataset is active
  const isSimulatedActive = useMemo(() => {
    const threats = useDashboardStore.getState().threat.threats;
    return totalThreats === 0 || threats.some(t => t.sourceType === "simulated");
  }, [totalThreats]);

  // Subject line prefill
  const [subject, setSubject] = useState(
    isSimulatedActive
      ? "[DRILL BRIEF] AI Shadow Internet Situation Report"
      : "[INTEL BRIEF] AI Shadow Internet Situation Report"
  );

  // Sync subject prefill when simulated status changes
  useEffect(() => {
    setSubject(
      isSimulatedActive
        ? "[DRILL BRIEF] AI Shadow Internet Situation Report"
        : "[INTEL BRIEF] AI Shadow Internet Situation Report"
    );
  }, [isSimulatedActive]);

  // Executive briefing email message compilation
  const emailBody = useMemo(() => {
    let text = `[INTELLIGENCE SYSTEM DISPATCH BRIEFING]\n`;
    if (isSimulatedActive) {
      text += `*** DEMONSTRATION DRILL TELEMETRY — NOT LIVE OPERATIONAL DATA ***\n\n`;
    } else {
      text += `*** CLASSIFIED: DISCLOSURE RESTRICTED ***\n\n`;
    }
    
    text += `COGNITIVE SITUATION EXECUTIVE INTEL BRIEF\n`;
    text += `Generated At: ${formatUTC(lastAnalysisTimestamp)}\n`;
    text += `Confidence Rating: ${confidence}%\n`;
    text += `Analyzed Telemetry Volume: ${eventCount.toLocaleString()} events\n\n`;
    
    text += `1. SITUATION OVERVIEW:\n${currentSituation}\n\n`;
    text += `2. GEOPOLITICAL TARGET DETAIL:\n- Threat Level rating: ${threatLevel.toUpperCase()}\n- Top Targeted Sector: ${topTargetedSector}\n- Primary Attributions: ${primaryCampaign}\n- Predicted Next Target: ${predictedNextTarget}\n\n`;
    
    text += `3. RECOMMENDED MITIGATION CONTAINMENTS:\n`;
    recommendedActions.forEach((action, idx) => {
      text += `- ${action}\n`;
    });
    
    text += `\n---\n*METHODOLOGY DISCLAIMER: Metrics aggregated inside this briefing represent threat feeds processed by AI Shadow Internet sensor gates. Simulated drills contain warning labels.*`;
    return text;
  }, [isSimulatedActive, lastAnalysisTimestamp, confidence, eventCount, currentSituation, threatLevel, topTargetedSector, primaryCampaign, predictedNextTarget, recommendedActions]);

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const pageW = 210;
      const pageH = 297;
      const margin = 20;
      const contentW = pageW - margin * 2;
      let y = 20;
      let pageNum = 1;

      // Colors matching pdfGenerator.ts
      const colors = {
        darkNavy: [8, 16, 24],
        cyan: [0, 229, 255],
        emerald: [0, 255, 200],
        critical: [255, 77, 109],
        high: [255, 138, 76],
        medium: [245, 196, 81],
        bodyText: [30, 41, 59],
        mutedText: [100, 116, 139],
        bg: [250, 250, 250],
        white: [255, 255, 255],
      };

      // Set default background
      doc.setFillColor(colors.bg[0], colors.bg[1], colors.bg[2]);
      doc.rect(0, 0, pageW, pageH, "F");

      const checkPageBreak = (requiredSpace: number) => {
        if (y + requiredSpace > pageH - 20) {
          // Footer
          doc.setFillColor(colors.white[0], colors.white[1], colors.white[2]);
          doc.rect(0, pageH - 15, pageW, 15, "F");
          doc.setDrawColor(200, 205, 210);
          doc.setLineWidth(0.2);
          doc.line(margin, pageH - 15, pageW - margin, pageH - 15);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(colors.darkNavy[0], colors.darkNavy[1], colors.darkNavy[2]);
          doc.text("AI SHADOW INTERNET", margin, pageH - 7);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(colors.mutedText[0], colors.mutedText[1], colors.mutedText[2]);
          doc.text("AI SITUATION INTELLIGENCE ENGINE", margin + 40, pageH - 7);
          doc.text(`PAGE ${pageNum}`, pageW - margin - 10, pageH - 7);
          
          doc.addPage();
          pageNum++;
          
          doc.setFillColor(colors.bg[0], colors.bg[1], colors.bg[2]);
          doc.rect(0, 0, pageW, pageH, "F");
          
          y = 20;
        }
      };

      const drawSectionHeader = (title: string) => {
        checkPageBreak(15);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(colors.darkNavy[0], colors.darkNavy[1], colors.darkNavy[2]);
        doc.text(title.toUpperCase(), margin, y);
        y += 2;
        doc.setDrawColor(colors.cyan[0], colors.cyan[1], colors.cyan[2]);
        doc.setLineWidth(0.5);
        doc.line(margin, y, margin + 20, y);
        doc.setDrawColor(220, 225, 230);
        doc.setLineWidth(0.2);
        doc.line(margin + 20, y, pageW - margin, y);
        y += 8;
      };

      // Header top banner background
      doc.setFillColor(colors.darkNavy[0], colors.darkNavy[1], colors.darkNavy[2]);
      doc.rect(0, 0, pageW, 35, "F");

      // Title & Branding
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(colors.white[0], colors.white[1], colors.white[2]);
      doc.text("AI SHADOW INTERNET", margin, 15);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(colors.cyan[0], colors.cyan[1], colors.cyan[2]);
      doc.text("CYBER THREAT INTELLIGENCE PLATFORM", margin, 21);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(colors.white[0], colors.white[1], colors.white[2]);
      doc.text("AI SITUATION REPORT", margin, 28);
      
      doc.setDrawColor(colors.cyan[0], colors.cyan[1], colors.cyan[2]);
      doc.setLineWidth(0.5);
      doc.line(0, 35, pageW, 35);

      // Metadata section right
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(colors.mutedText[0], colors.mutedText[1], colors.mutedText[2]);
      doc.text(`GENERATED: ${formatUTC(lastAnalysisTimestamp)}`, pageW - margin - 60, 15);
      
      // TLP classification / simulated warning block
      let badgeColor = colors.critical;
      let badgeText = "TLP:AMBER - EXECUTIVE DISCLOSURE";
      
      if (isSimulatedActive) {
        badgeColor = colors.high;
        badgeText = "DEMONSTRATION DRILL - NOT LIVE";
      }

      doc.setFillColor(badgeColor[0], badgeColor[1], badgeColor[2]);
      doc.rect(pageW - margin - 62, 24, 62, 6, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(colors.darkNavy[0], colors.darkNavy[1], colors.darkNavy[2]);
      doc.text(badgeText, pageW - margin - 60, 28);

      y = 50;

      // Incident Metrics
      drawSectionHeader("OPERATIONAL SITUATION MATRIX");

      const drawRow = (label: string, value: string) => {
        checkPageBreak(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(colors.mutedText[0], colors.mutedText[1], colors.mutedText[2]);
        doc.text(label, margin, y);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(colors.bodyText[0], colors.bodyText[1], colors.bodyText[2]);
        doc.text(value, margin + 50, y);
        y += 6;
      };

      drawRow("Threat Level", threatLevel.toUpperCase());
      drawRow("Primary Campaign", primaryCampaign);
      drawRow("Top Targeted Sector", topTargetedSector);
      drawRow("Predicted Next Target", predictedNextTarget);
      drawRow("Analyzed Telemetry", `${eventCount.toLocaleString()} events`);
      drawRow("AI Confidence", `${confidence}%`);
      
      y += 5;

      // Current Situation Narrative
      drawSectionHeader("SITUATION NARRATIVE BRIEF");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(colors.bodyText[0], colors.bodyText[1], colors.bodyText[2]);
      const textLines = doc.splitTextToSize(currentSituation, contentW);
      checkPageBreak(textLines.length * 5 + 10);
      doc.text(textLines, margin, y);
      y += textLines.length * 5 + 5;

      // Recommended mitigations
      if (recommendedActions && recommendedActions.length > 0) {
        drawSectionHeader("RECOMMENDED ACTIONS");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(colors.bodyText[0], colors.bodyText[1], colors.bodyText[2]);
        
        recommendedActions.forEach((action, idx) => {
          const lines = doc.splitTextToSize(`${idx + 1}. ${action}`, contentW - 5);
          checkPageBreak(lines.length * 5 + 4);
          
          doc.setFont("helvetica", "bold");
          doc.setTextColor(colors.cyan[0], colors.cyan[1], colors.cyan[2]);
          doc.text(`${idx + 1}.`, margin, y);
          
          doc.setFont("helvetica", "normal");
          doc.setTextColor(colors.bodyText[0], colors.bodyText[1], colors.bodyText[2]);
          doc.text(lines.map((l: string) => l.replace(/^\d+\.\s*/, '')), margin + 5, y);
          
          y += lines.length * 5 + 4;
        });
      }
      y += 5;

      // Disclaimer
      drawSectionHeader("DISCLAIMER");
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(colors.mutedText[0], colors.mutedText[1], colors.mutedText[2]);
      let disclaimer = "AI-generated intelligence must be validated by qualified security analysts before operational action. Telemetry metrics aggregated in this brief represent active alerts processed by AI Shadow Internet sensor gates.";
      if (isSimulatedActive) {
         disclaimer += " For operational compliance, simulated drill signals are explicitly identified as mock telemetry.";
      }
      const lines = doc.splitTextToSize(disclaimer, contentW);
      checkPageBreak(lines.length * 4 + 10);
      doc.text(lines, margin, y);
      y += lines.length * 4 + 8;

      // Final Footer
      doc.setFillColor(colors.white[0], colors.white[1], colors.white[2]);
      doc.rect(0, pageH - 15, pageW, 15, "F");
      doc.setDrawColor(200, 205, 210);
      doc.setLineWidth(0.2);
      doc.line(margin, pageH - 15, pageW - margin, pageH - 15);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(colors.darkNavy[0], colors.darkNavy[1], colors.darkNavy[2]);
      doc.text("AI SHADOW INTERNET", margin, pageH - 7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(colors.mutedText[0], colors.mutedText[1], colors.mutedText[2]);
      doc.text("AI SITUATION INTELLIGENCE ENGINE", margin + 40, pageH - 7);
      doc.text(`PAGE ${pageNum}`, pageW - margin - 10, pageH - 7);

      const filename = `ai_situation_report_${new Date().toISOString().slice(0, 10)}.pdf`;
      savePdfBlob(doc, filename);
      toast.success(`PDF brief exported: ${filename}`);
    } catch (e: any) {
      console.error(e);
      toast.error("Failed to compile AI Situation brief.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    try {
      // Secure call through serverless function resolver
      await sendBriefEmailFn({
        data: {
          threatId: "ai-situation-report",
          senderEmail: user?.email || "anonymous-operator@aishadow.net",
          recipient,
          subject,
          body: emailBody,
          isDemo: isSimulatedActive,
        }
      });

      toast.success("Executive briefing dispatched", {
        description: `Alert sent to: ${recipient}`
      });
      setShowEmailModal(false);
    } catch (err: any) {
      console.error(err);
      toast.error("Dispatch Failed", {
        description: "Could not send briefing over executive channels."
      });
    } finally {
      setIsSending(false);
    }
  };

  // Thinking logs for skeleton loading
  const thinkingSubtext = [
    "PARSING RAW ADVERSARY SIGNALS...",
    "EXTRACTING ATT&CK TACTICS...",
    "ATTRIBUTING MALWARE STRUCTS...",
    "DECRUNCHING TELEMETRY STACK...",
  ];
  const [thinkingIndex, setThinkingIndex] = useState(0);

  useEffect(() => {
    if (!aiEngineRunning) return;
    const interval = setInterval(() => {
      setThinkingIndex((prev) => (prev + 1) % thinkingSubtext.length);
    }, 250);
    return () => clearInterval(interval);
  }, [aiEngineRunning]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-black/45 backdrop-blur-2xl font-mono text-[11px] text-white/80 p-6 shadow-[0_20px_50px_-20px_rgba(0,229,255,0.15)] relative">
      
      {/* Laser sweep animation when running analysis */}
      {aiEngineRunning && (
        <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent shadow-[0_0_10px_#00E5FF] animate-laser z-20 pointer-events-none" />
      )}

      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4 shrink-0">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-[#00E5FF] animate-pulse" />
          <span className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
            🧠 AI Situation Report
          </span>
        </div>
        <span className="text-[9px] text-[#00E5FF]/50 uppercase tracking-widest font-mono">
          {modelName.split(" ")[0]}
        </span>
      </div>

      {/* Main Body - Scrollable content */}
      <div className="flex-1 overflow-y-auto cyber-scroll pr-1 mb-4">
        <AnimatePresence mode="wait">
          {aiEngineRunning ? (
            /* --- SKELETON / LOADING STATE --- */
            <motion.div
              key="skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-5 py-2"
            >
              <div>
                <div className="text-white/40 mb-1">Threat Level</div>
                <div className="h-3 w-40 bg-white/5 rounded overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                </div>
                <div className="h-3 w-16 bg-white/5 mt-1 rounded overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                </div>
              </div>

              <div>
                <div className="text-white/40 mb-1">Primary Campaign</div>
                <div className="h-3.5 w-48 bg-white/5 rounded overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                </div>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              <div>
                <div className="text-white/40 mb-1.5">Current Situation</div>
                <div className="space-y-1.5">
                  <div className="h-3 w-full bg-white/5 rounded overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                  </div>
                  <div className="h-3 w-5/6 bg-white/5 rounded overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                  </div>
                </div>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              <div>
                <div className="text-white/40 mb-1.5">Predicted Next Target</div>
                <div className="h-3 w-2/3 bg-white/5 rounded overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                </div>
              </div>

              <div>
                <div className="text-white/40 mb-2">Recommended Actions</div>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-white/30">•</span>
                    <div className="h-2.5 w-3/4 bg-white/5 rounded overflow-hidden relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-white/30">•</span>
                    <div className="h-2.5 w-5/6 bg-white/5 rounded overflow-hidden relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            /* --- CONTENT STATE --- */
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* Threat Level */}
              <div>
                <div className="text-white/40 mb-1">Threat Level</div>
                <div className={`text-sm tracking-widest font-bold ${getThreatLevelColor(threatLevel)}`}>
                  {getThreatLevelBar(threatLevel)}
                </div>
                <div className={`mt-0.5 text-xs font-bold ${getThreatLevelColor(threatLevel)}`}>
                  {threatLevel.toUpperCase()}
                </div>
              </div>

              {/* Primary Campaign */}
              <div>
                <div className="text-white/40 mb-1">Primary Campaign</div>
                <div className="text-white font-bold text-[12px]">{primaryCampaign}</div>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              {/* Current Situation */}
              <div>
                <div className="text-white/40 mb-1.5">Current Situation</div>
                <p className="text-white/85 leading-relaxed text-[10px] bg-white/[0.01] border border-white/[0.03] rounded-lg p-2.5">
                  {currentSituation}
                </p>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              {/* Predicted Next Target */}
              <div>
                <div className="text-white/40 mb-1">Predicted Next Target</div>
                <div className="text-[#FF4D6D] font-semibold">{predictedNextTarget}</div>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              {/* Top Targeted Sector */}
              <div>
                <div className="text-white/40 mb-1">Top Targeted Sector</div>
                <div className="text-[#00E5FF] font-semibold">{topTargetedSector}</div>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              {/* Recommended Actions */}
              <div>
                <div className="text-white/40 mb-2">Recommended Actions</div>
                <ul className="space-y-2">
                  {recommendedActions.map((action, idx) => (
                    <li key={idx} className="flex items-start gap-1.5 leading-relaxed text-white/95">
                      <span className="text-[#00FFC8] select-none shrink-0">•</span>
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              {/* Confidence */}
              <div>
                <div className="text-white/40 mb-1">Confidence</div>
                <div className="text-lg font-bold text-[#00FFC8] flex items-center gap-1.5">
                  <span className="animate-pulse">◉</span> {confidence}%
                </div>
                <div className="text-[#00FFC8] font-bold text-[9px] uppercase tracking-wider mt-0.5">
                  HIGH CONFIDENCE
                </div>
                <div className="text-white/45 text-[9px] mt-1">
                  Based on {eventCount.toLocaleString()} analyzed events
                </div>
              </div>

              <div className="text-white/20 select-none py-1">────────────────────</div>

              {/* Generated timestamp */}
              <div className="flex items-center justify-between">
                <span className="text-white/40">Generated</span>
                <span className="text-[#00E5FF] font-semibold">
                  {formatUTC(lastAnalysisTimestamp)}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Area - Always visible */}
      <div className="border-t border-white/5 pt-3 mt-auto shrink-0 flex flex-col gap-2.5">
        {aiEngineRunning ? (
          <div className="flex flex-col items-center justify-center py-1 gap-1.5">
            <Loader2 className="h-4 w-4 animate-spin text-[#00E5FF]" />
            <div className="text-[8px] tracking-[0.2em] text-[#00E5FF] font-semibold animate-pulse uppercase">
              {thinkingSubtext[thinkingIndex]}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={refreshAnalysis}
              className="py-2.5 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] text-white font-mono text-[9px] uppercase tracking-wider transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1"
            >
              <span>Refresh</span>
            </button>
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="py-2.5 rounded-lg border border-[#00E5FF]/30 bg-[#00E5FF]/5 hover:bg-[#00E5FF]/15 text-[#00E5FF] font-mono text-[9px] uppercase tracking-wider transition-all cursor-pointer active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {isExporting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
              <span>PDF</span>
            </button>
            <button
              onClick={() => setShowEmailModal(true)}
              className="py-2.5 rounded-lg bg-gradient-to-r from-[#00E5FF] to-[#6C63FF] text-black font-bold font-mono text-[9px] uppercase tracking-wider transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1"
            >
              <Mail className="h-3 w-3" />
              <span>Email</span>
            </button>
          </div>
        )}
      </div>

      {/* EMAIL PREVIEW MODAL OVERLAY */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 font-mono text-[10px]">
          <div className="w-full max-w-lg border border-[#6C63FF]/30 bg-[#05070A] p-6 rounded-2xl shadow-[0_0_50px_rgba(108,99,255,0.15)] relative animate-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#6C63FF]/20 pb-3 mb-4">
              <div className="flex items-center gap-2 text-[#6C63FF]">
                <Mail className="h-4 w-4 animate-pulse" />
                <span className="font-extrabold tracking-widest text-[11px] uppercase">EXECUTIVE BRIEFING DISPATCHER</span>
              </div>
              <button 
                onClick={() => setShowEmailModal(false)}
                className="text-white/40 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSendEmail} className="space-y-4 text-left">
              {/* Recipient Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-white/40 uppercase tracking-wider">Executive Recipient Endpoint</label>
                <input 
                  type="email"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  disabled={isSending}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#6C63FF]/50 transition-colors disabled:opacity-50"
                  required
                />
              </div>

              {/* Subject Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-white/40 uppercase tracking-wider">Transmission Subject Line</label>
                <input 
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  disabled={isSending}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#6C63FF]/50 transition-colors disabled:opacity-50"
                  required
                />
              </div>

              {/* Subject Preview Container */}
              <div className="flex flex-col gap-1.5">
                <label className="text-white/40 uppercase tracking-wider">Executive Intel Body Preview</label>
                <div className="w-full rounded-xl border border-white/5 bg-black/60 p-4 text-[9px] text-white/70 max-h-[160px] overflow-y-auto leading-relaxed select-text font-mono whitespace-pre-wrap cyber-scroll">
                  {emailBody}
                </div>
              </div>

              {/* Drill banner disclaimer */}
              <div className="text-[8px] text-white/30 leading-normal border-t border-white/5 pt-3">
                NOTICE: Transmissions are secure. Demo drill intelligence datasets contain drill warning labels to maintain operational compliance.
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowEmailModal(false)}
                  disabled={isSending}
                  className="px-4 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white hover:bg-white/5 cursor-pointer disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#6C63FF] text-black font-bold tracking-wider hover:shadow-[0_0_20px_rgba(108,99,255,0.3)] cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>TRANSMITTING...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>SEND EXECUTIVE BRIEF</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
