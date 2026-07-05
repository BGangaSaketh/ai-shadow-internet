import React, { useState } from "react";
import { Threat } from "./useThreatFeed";
import { X, ShieldAlert, Sparkles, Server, Clock, MapPin, Building, Send, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/core/store/authStore";
import { alertService } from "@/services/alertService";
import { toast } from "sonner";

interface ThreatPopupProps {
  threat: Threat;
  onClose: () => void;
}

const sevColor: Record<string, string> = {
  crit: "#FF4D6D",
  high: "#FF9F43",
  med: "#00E5FF",
  low: "#00FFC8",
};

const generateAIAnalysis = (threat: Threat) => {
  const { targetCountry, targetIndustry, category, severity, sourceCountry, attackerActor } = threat;
  
  const intensity = severity === "crit" 
    ? "critical surge of 48%" 
    : severity === "high" 
      ? "high-volume increase of 34%" 
      : "moderate anomaly spike of 18%";
  
  const actorMention = attackerActor ? ` attributed to advanced persistence group ${attackerActor}` : "";
  const sourceMention = ` originating from vectors in ${sourceCountry}`;
  
  const actions: Record<string, string> = {
    Ransomware: "Immediate isolation of exposed SMB host networks, deployment of network-wide zero-trust segmentation, and verification of air-gapped backups.",
    DDoS: "Rerouting ingress edge streams to mitigation scrubbers, activation of burst rate-limits on external gateways, and monitoring upstream interfaces.",
    Phishing: "Quarantining inbound MX gateways, forcing global session resets for exposed users, and enabling strict DNS SPF/DKIM verification policies.",
    Malware: "Triggering automated endpoint host quarantine, blocking outbound communication to known malicious IP nodes, and running payload scans.",
    Exploit: "Swift deployment of patch updates, isolating vulnerable ports in the DMZ segment, and conducting threat-hunting for lateral movement."
  };

  const actionText = actions[category] || "Conducting comprehensive log reviews and executing automated asset quarantine playbooks.";

  return `${targetIndustry || "Infrastructure"} organizations in ${targetCountry} have experienced a ${intensity} in ${category} events over the last 6 hours${sourceMention}${actorMention}. Recommendations: ${actionText}`;
};

export const ThreatPopup: React.FC<ThreatPopupProps> = ({ threat, onClose }) => {
  const {
    id,
    sourceCountry,
    sourceCity,
    targetCountry,
    targetCity,
    category,
    severity,
    time,
    targetIndustry,
    attackerActor,
    status
  } = threat;

  const color = sevColor[severity];
  const severityScore = { crit: "9.8 CRIT", high: "7.8 HIGH", med: "5.4 MED", low: "2.1 LOW" }[severity];
  const aiParagraph = generateAIAnalysis(threat);

  const { profile, user } = useAuthStore();
  const [showComposer, setShowComposer] = useState(false);
  const [recipient, setRecipient] = useState("soc-director@company.com");
  const [summary, setSummary] = useState(aiParagraph);
  const [customAction, setCustomAction] = useState(
    severity === "crit" ? "Deploy network segment quarantine immediately." : "Audit edge interface logs."
  );
  
  // Alert dispatch states
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  // Authorization check (Operator privilege level)
  const isAuthorized = profile && ["CISO", "SOC Analyst", "Security Engineer", "Administrator"].includes(profile.role);

  const handleSendAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorized) {
      toast.error("Dispatch Blocked: Insufficient operator privilege level.");
      return;
    }

    if (isSent) {
      toast.warning("Duplicate Prevented: Alert already logged for this anomaly.");
      return;
    }

    setIsSending(true);
    setDispatchError(null);

    // Simulate Server-side SMTP delivery & save to DB
    setTimeout(async () => {
      const emailLog = {
        threatId: id,
        senderEmail: user?.email || "anonymous-operator@aishadow.net",
        recipientDestination: recipient,
        threatTitle: `${category.toUpperCase()} Escalation in ${targetCountry}`,
        severity: severity,
        status: "success" as const,
        isDemo: true,
        deliveryChannel: "email" as const
      };

      // Call alert logging service
      const dbSuccess = await alertService.logAlertDelivery(emailLog);
      
      // We succeed locally regardless of DB failures (Requirement 10)
      setIsSending(false);
      setIsSent(true);
      setShowComposer(false);

      if (dbSuccess) {
        toast.success(`Security alert dispatched and logged: [DRILL] ${emailLog.threatTitle}`);
      } else {
        toast.success(`Security alert dispatched (local fallback): [DRILL] ${emailLog.threatTitle}`);
      }
    }, 1500);
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <>
      <div className="absolute bottom-4 left-4 right-4 md:right-4 md:top-4 md:bottom-4 md:left-auto md:w-80 glass-card p-5 border border-white/10 shadow-2xl flex flex-col justify-between z-30 transition-all duration-300 animate-in fade-in slide-in-from-bottom-8 md:slide-in-from-right-8 duration-200 max-h-[85%] md:max-h-none overflow-y-auto">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" style={{ color }} />
              <span className="font-mono text-xs uppercase tracking-widest text-white/50">Intelligence File</span>
            </div>
            <button
              onClick={onClose}
              aria-label="Close threat details"
              className="text-white/40 hover:text-white transition-colors p-1 hover:bg-white/5 rounded-md cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Threat Title */}
          <div className="mt-4">
            <span
              className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border"
              style={{ color, borderColor: `${color}30`, backgroundColor: `${color}10` }}
            >
              {category}
            </span>
            <h4 className="text-sm md:text-base font-bold text-white mt-2">
              {category} Activity in {targetCountry}
            </h4>
          </div>

          {/* Details Grid */}
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center gap-3 text-[11px] md:text-xs">
              <Clock className="h-3.5 w-3.5 text-white/40" />
              <div className="flex-1 text-white/60">Observed Time</div>
              <div className="font-mono text-white/80">{time} UTC</div>
            </div>

            <div className="flex items-start gap-3 text-[11px] md:text-xs">
              <MapPin className="h-3.5 w-3.5 text-white/40 mt-0.5" />
              <div className="flex-1 text-white/60">Source Vector</div>
              <div className="text-right text-white/80">
                {sourceCity}, {sourceCountry}
              </div>
            </div>

            <div className="flex items-start gap-3 text-[11px] md:text-xs">
              <Server className="h-3.5 w-3.5 text-white/40 mt-0.5" />
              <div className="flex-1 text-white/60">Target Asset</div>
              <div className="text-right text-white/80">
                {targetCity}, {targetCountry}
              </div>
            </div>

            {targetIndustry && (
              <div className="flex items-center gap-3 text-[11px] md:text-xs">
                <Building className="h-3.5 w-3.5 text-white/40" />
                <div className="flex-1 text-white/60">Affected Sector</div>
                <div className="text-white/80 text-right">{targetIndustry}</div>
              </div>
            )}

            {attackerActor && (
              <div className="flex items-center gap-3 text-[11px] md:text-xs border-t border-white/5 pt-2">
                <div className="flex-1 text-white/40 font-mono text-[9px] uppercase">Threat Actor</div>
                <div className="font-semibold text-right" style={{ color }}>
                  {attackerActor}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] md:text-xs border-t border-white/5 pt-2">
              <div className="text-white/40 font-mono text-[9px] uppercase">Severity Rating</div>
              <span className="font-bold text-xs md:text-sm" style={{ color }}>
                {severityScore}
              </span>
            </div>
          </div>
        </div>

        {/* AI Recommendation Footer */}
        <div className="border-t border-white/5 pt-3 mt-3 space-y-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00FFC8]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Copilot Analysis</span>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-white/70 bg-[#00FFC8]/5 border border-[#00FFC8]/10 rounded-xl p-2.5">
              {aiParagraph}
            </p>
          </div>

          <div className="flex items-center justify-between text-[8px] font-mono text-white/30">
            <span>STATUS</span>
            <span className="font-semibold" style={{ color: status === "Active" ? "#FF4D6D" : "#00FFC8" }}>
              {status.toUpperCase()}
            </span>
          </div>

          {/* Dispatch Alert Button */}
          {status === "Active" && (
            <button
              onClick={() => setShowComposer(true)}
              disabled={isSent}
              className={`w-full py-2.5 rounded-xl text-center text-xs font-bold font-mono tracking-wider flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer border ${
                isSent
                  ? "bg-[#00FFC8]/10 border-[#00FFC8]/30 text-[#00FFC8]"
                  : "bg-[#FF4D6D]/10 border-[#FF4D6D]/40 text-[#FF4D6D] hover:bg-[#FF4D6D]/20 hover:shadow-[0_0_15px_rgba(255,77,109,0.2)] active:scale-[0.98]"
              }`}
            >
              {isSent ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>ALERT DISPATCHED</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5 animate-pulse" />
                  <span>DISPATCH CRITICAL ALERT</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* SECURE COMPOSER MODAL OVERLAY */}
      {showComposer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 font-mono text-[10px]">
          <div className="w-full max-w-md border border-[#FF4D6D]/30 bg-[#05070A] p-6 rounded-2xl shadow-[0_0_50px_rgba(255,77,109,0.15)] relative animate-in zoom-in-95 duration-200">
            
            {/* Header Warning */}
            <div className="flex items-center justify-between border-b border-[#FF4D6D]/20 pb-3 mb-4">
              <div className="flex items-center gap-2 text-[#FF4D6D]">
                <ShieldAlert className="h-4 w-4 text-[#FF4D6D] animate-pulse" />
                <span className="font-extrabold tracking-widest text-[11px] uppercase">SECURE DIRECTIVE COMPOSER</span>
              </div>
              <button 
                onClick={() => setShowComposer(false)}
                className="text-white/40 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSendAlert} className="space-y-4">
              
              {/* Privilege validation notice */}
              {!isAuthorized && (
                <div className="bg-[#FF4D6D]/10 border border-[#FF4D6D]/30 text-[#FF4D6D] p-3 rounded-xl flex gap-2 items-start">
                  <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-[9px] uppercase">INSUFFICIENT OPERATOR CLASS</strong>
                    Your current profile level ({profile?.role || "GUEST"}) does not carry alert dispatch clearance.
                  </div>
                </div>
              )}

              {/* Title & Metadata */}
              <div className="grid grid-cols-2 gap-3 text-[9px] bg-white/[0.01] border border-white/5 rounded-xl p-3">
                <div>
                  <span className="text-white/30 block">INCIDENT VALUE</span>
                  <span className="text-white font-bold text-[10.5px]">{category} Incident</span>
                </div>
                <div>
                  <span className="text-white/30 block">SEVERITY LEVEL</span>
                  <span className="font-bold text-[10.5px]" style={{ color }}>{severityScore}</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-white/5">
                  <span className="text-white/30 block">TARGET DOMAIN</span>
                  <span className="text-white font-medium">{targetCity}, {targetCountry} ({targetIndustry})</span>
                </div>
              </div>

              {/* Secure Recipient Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-white/40 uppercase tracking-wider">Recipient Destination Endpoint</label>
                <input 
                  type="email"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="e.g. director@cert.org"
                  disabled={isSending || !isAuthorized}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-white placeholder-white/20 outline-none focus:border-[#FF4D6D]/50 transition-colors disabled:opacity-50"
                  required
                />
              </div>

              {/* Custom Summary Text Area */}
              <div className="flex flex-col gap-1.5">
                <label className="text-white/40 uppercase tracking-wider">Escalation Summary Dossier</label>
                <textarea 
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  disabled={isSending || !isAuthorized}
                  rows={4}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-[9.5px] leading-relaxed text-white outline-none focus:border-[#FF4D6D]/50 transition-colors resize-none disabled:opacity-50"
                  required
                />
              </div>

              {/* Tactical Containment Action Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-white/40 uppercase tracking-wider">Operational Containment Action</label>
                <input 
                  type="text"
                  value={customAction}
                  onChange={(e) => setCustomAction(e.target.value)}
                  disabled={isSending || !isAuthorized}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#FF4D6D]/50 transition-colors disabled:opacity-50"
                  required
                />
              </div>

              {/* Demo Badge disclaimer */}
              <div className="text-[8px] text-white/30 leading-normal border-t border-white/5 pt-3">
                NOTICE: To ensure compliance, all outgoing dispatch signals automatically include secure **[DEMO / DRILL TELEMETRY]** headers. Operational keys are simulated.
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  disabled={isSending}
                  className="px-4 py-2.5 rounded-xl border border-white/10 text-white/50 hover:text-white hover:bg-white/5 cursor-pointer disabled:opacity-40"
                >
                  Abort
                </button>
                <button
                  type="submit"
                  disabled={isSending || !isAuthorized}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF4D6D] to-[#6C63FF] text-white font-bold tracking-wider hover:shadow-[0_0_20px_rgba(255,77,109,0.3)] cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>DISPATCHING...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>DISPATCH SIGNAL</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </>
  );
};
