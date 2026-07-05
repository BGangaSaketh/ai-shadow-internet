// src/core/store/dashboardTypes.ts

// Core Threat definition (minimal fields used across the app)
export type Threat = {
  id: string;
  severity: 'crit' | 'high' | 'med' | 'low';
  status: string;
  category: string;
  targetCountry: string;
  targetCity?: string;
  targetCoords?: { x: number; y: number };
  sourceCountry: string;
  sourceCity?: string;
  sourceCoords?: { x: number; y: number };
  time?: string;
  targetIndustry?: string;
  attackerActor?: string;
  summary?: string;
  sector?: string;
  attackVector?: string;
  affectedAssets?: string[];
  confidence?: number;
  sourceType?: string;
};

// Threat domain state
export interface ThreatState {
  threats: Threat[];
  selectedThreatId: string | null;
  hoveredThreatId: string | null;
  undoStack: string[]; // previous selections for undo/back navigation
}

// AI context state
export interface AIContext {
  activeThreatId: string | null;
  summary: string;
  recommendations: string[]; // placeholder for recommendation objects
  confidence: number; // 0-100
  status: 'idle' | 'generating' | 'ready' | 'error';
  generatedAt?: Date;
  
  // AI Engine State
  aiEngineRunning: boolean;
  modelName: string;
  lastAnalysisTimestamp?: number;
  
  // Situation Report Fields
  threatLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  primaryCampaign: string;
  currentSituation: string;
  predictedNextTarget: string;
  topTargetedSector: string;
  recommendedActions: string[];
}

// Metrics state – totals, trends, timestamps, and auxiliary data
export interface MetricsState {
  totals: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    totalThreats: number;
  };
  trends: {
    lastHour: number;
    last24Hours: number;
    delta: number;
  };
  updatedAt?: Date; // last time metrics were recalculated
  severityCounts?: Record<string, number>; // optional map for future extensions
  countries?: string[]; // list of unique countries present in threats
}

// UI / notification state (max 3 toasts)
export interface UIState {
  toastQueue: Toast[]; // limited to a maximum of 3 entries
}

export interface Toast {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'error' | 'warning';
  duration?: number; // ms
}

export interface CustomScenario {
  id: string;
  name: string;
  description: string;
  category: string;
  actor: string;
  sourceCountries: string[];
  targetCountries: string[];
  targetSectors: string[];
  severityMix: { crit: number; high: number; medium: number; low: number };
  frequency: number; // Threats per second relative to speed
  threatCount: number;
}

// Presentation mode (formerly DemoMode)
export interface PresentationMode {
  enabled: boolean;
  scenario: string | null; // Supports preset IDs or CustomScenario IDs
  speed: number; // 1 = normal speed
  autoplay: boolean;
  customScenarios: CustomScenario[];
}

// Root store state
export interface DashboardState {
  version: number;
  threat: ThreatState;
  ai: AIContext;
  metrics: MetricsState;
  ui: UIState;
  presentation: PresentationMode;
}
