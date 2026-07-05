// src/core/speech/speechScripts.ts
// Mission Control Voice scripts — one function per event type.
// Each returns a phrase string (or picks randomly from variants).
// Keep phrasing short, authoritative, present-tense.

import type { SpeechEventType } from "./speechTypes";

// ─── Variant pools ──────────────────────────────────────────────
const BOOT_LINES = [
  "Shadow Intelligence Engine initialized. Monitoring protocols active.",
  "Secure enclave established. Telemetry streams connected.",
  "Cognitive SOC assistant online. Standing by for command.",
];

const PRESENTATION_START_LINES = [
  "Synthetic simulation active. Threat generation engine engaged.",
  "Sandbox mode initialized. Deploying drill scenarios.",
];

const PRESENTATION_STOP_LINES = [
  "Drill concluded. Reverting to passive monitoring posture.",
  "Simulation halted. Telemetry archived.",
];

const CRITICAL_THREAT_LINES = [
  (actor: string, category: string, target: string) =>
    `Critical alert. ${category} signatures isolated targeting ${target}. Adversary profile matches ${actor}.`,
  (actor: string, category: string, target: string) =>
    `Incursion detected. ${actor} is initiating a ${category} sequence against ${target}.`,
  (_a: string, category: string, target: string) =>
    `High severity anomaly. ${category} vectors confirmed on ${target} perimeters.`,
];

const THREAT_MITIGATED_LINES = [
  "Vector contained. Post-incident analysis underway.",
  "Quarantine successful. Threat isolated from network core.",
];

const RISK_CRITICAL_LINES = [
  (score: number) =>
    `Attention. Global Posture Index is critical at ${score}. Escalate immediately.`,
  (score: number) =>
    `Risk threshold breached. Organizational index at ${score}. Deploy countermeasures.`,
];

const RISK_ELEVATED_LINES = [
  (score: number) => `Posture index elevated to ${score}. Monitoring threat vectors closely.`,
];

const RISK_NORMAL_LINES = [
  "Posture index stabilized. Returning to baseline operations.",
  "Pressure reduced. Threat environment is within acceptable parameters.",
];

const AI_PREDICTION_LINES = [
  (prediction: string) =>
    `Predictive model updated. Adversary is likely pivoting toward ${prediction}.`,
  (prediction: string) =>
    `Cognitive forecast indicates lateral movement toward ${prediction}.`,
];

const REPORT_GENERATED_LINES = [
  "Intelligence briefing compiled and stored in operations ledger.",
  "Executive report generated successfully.",
];

const SCENARIO_LINES: Record<string, string[]> = {
  Ransomware: [
    "Simulating ransomware deployment. Encryption signatures detected on critical nodes.",
    "Drill active. Healthcare infrastructure is reporting lateral movement and file locking.",
  ],
  Phishing: [
    "Credential harvesting drill initiated. High volume social engineering payloads in transit.",
    "Simulating widespread phishing campaign against identity providers.",
  ],
  Botnet: [
    "DDoS scenario active. Volumetric saturation detected on edge load balancers.",
    "Botnet flood simulated. Ingress bandwidth approaching critical limits.",
  ],
  ZeroDay: [
    "Zero-day exploit drill running. Remote code execution active on utility control systems.",
    "Simulating advanced persistent threat utilizing undisclosed vulnerability vectors.",
  ],
};

const NOTIFICATION_CRITICAL_LINES = [
  (title: string) => `Urgent directive. ${title}. Immediate review advised.`,
  (title: string) => `Critical dispatch received. ${title}.`,
];

// ─── Picker utility ─────────────────────────────────────────────

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Public resolver ─────────────────────────────────────────────

export interface ScriptContext {
  eventType: SpeechEventType;
  actor?: string;
  category?: string;
  target?: string;
  riskScore?: number;
  prediction?: string;
  scenarioId?: string;
  notifTitle?: string;
}

export function resolveScript(ctx: ScriptContext): string {
  switch (ctx.eventType) {
    case "boot_complete":
      return pick(BOOT_LINES);

    case "presentation_start":
      return pick(PRESENTATION_START_LINES);

    case "presentation_stop":
      return pick(PRESENTATION_STOP_LINES);

    case "scenario_launched": {
      const pool = SCENARIO_LINES[ctx.scenarioId ?? ""] ?? PRESENTATION_START_LINES;
      return pick(pool);
    }

    case "critical_threat_detected": {
      const fn = pick(CRITICAL_THREAT_LINES);
      return fn(ctx.actor ?? "Unknown Actor", ctx.category ?? "threat", ctx.target ?? "unknown targets");
    }

    case "threat_mitigated":
      return pick(THREAT_MITIGATED_LINES);

    case "risk_score_critical": {
      const fn = pick(RISK_CRITICAL_LINES);
      return fn(ctx.riskScore ?? 85);
    }

    case "risk_score_elevated": {
      const fn = pick(RISK_ELEVATED_LINES);
      return fn(ctx.riskScore ?? 65);
    }

    case "risk_score_normal":
      return pick(RISK_NORMAL_LINES);

    case "ai_prediction_updated": {
      const fn = pick(AI_PREDICTION_LINES);
      return fn(ctx.prediction ?? "critical infrastructure providers");
    }

    case "report_generated":
      return pick(REPORT_GENERATED_LINES);

    case "notification_critical": {
      const fn = pick(NOTIFICATION_CRITICAL_LINES);
      return fn(ctx.notifTitle ?? "critical event");
    }

    case "copilot_response":
      return "AI Copilot analysis complete. Response is ready for review.";

    default:
      return "System event logged.";
  }
}
