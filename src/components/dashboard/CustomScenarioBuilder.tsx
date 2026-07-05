import React, { useState } from "react";
import { X, Plus, Save, Activity, Globe } from "lucide-react";
import { useDashboardStore } from "@/core/store/dashboardStore";

export function CustomScenarioBuilder({ onClose }: { onClose: () => void }) {
  const addCustomScenario = useDashboardStore((s: any) => s.addCustomScenario);

  const [name, setName] = useState("");
  const [actor, setActor] = useState("Unknown");
  const [category, setCategory] = useState("DDoS");
  const [targetSectors, setTargetSectors] = useState("Finance, Energy");
  const [severityCrit, setSeverityCrit] = useState(10);
  const [severityHigh, setSeverityHigh] = useState(40);
  const [severityMed, setSeverityMed] = useState(30);
  const [severityLow, setSeverityLow] = useState(20);

  const handleSave = () => {
    if (!name) return;
    addCustomScenario({
      id: `custom-${Date.now()}`,
      name,
      description: "Custom user-generated scenario drill.",
      category,
      actor,
      sourceCountries: ["Russia", "China", "Iran", "North Korea"], // Simplified for builder
      targetCountries: ["USA", "UK", "Germany"],
      targetSectors: targetSectors.split(",").map(s => s.trim()),
      severityMix: { crit: severityCrit, high: severityHigh, medium: severityMed, low: severityLow },
      frequency: 2, // 2 threats per second at 1x speed
      threatCount: 100, // Total simulated threats
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-xl bg-[#0A0D14] border border-[#6C63FF]/30 rounded-xl shadow-[0_0_50px_rgba(108,99,255,0.15)] overflow-hidden font-mono text-sm">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#6C63FF]/5">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-[#6C63FF]" />
            <h2 className="font-bold text-white tracking-widest uppercase text-xs">
              Custom Intelligence Scenario Builder
            </h2>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] text-white/50 uppercase tracking-widest mb-1.5">Scenario Name</label>
              <input 
                type="text" 
                value={name} 
                onChange={e => setName(e.target.value)} 
                className="w-full bg-black/50 border border-white/10 rounded px-3 py-2 text-white outline-none focus:border-[#6C63FF]" 
                placeholder="e.g. Midnight Blizzard Surge" 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-white/50 uppercase tracking-widest mb-1.5">Primary Actor</label>
                <input 
                  type="text" 
                  value={actor} 
                  onChange={e => setActor(e.target.value)} 
                  className="w-full bg-black/50 border border-white/10 rounded px-3 py-2 text-white outline-none focus:border-[#6C63FF]" 
                />
              </div>
              <div>
                <label className="block text-[10px] text-white/50 uppercase tracking-widest mb-1.5">Attack Category</label>
                <select 
                  value={category} 
                  onChange={e => setCategory(e.target.value)} 
                  className="w-full bg-black/50 border border-white/10 rounded px-3 py-2 text-white outline-none focus:border-[#6C63FF] appearance-none"
                >
                  <option value="DDoS">DDoS Flood</option>
                  <option value="Ransomware">Ransomware</option>
                  <option value="Phishing">Spear Phishing</option>
                  <option value="Exploit">Zero-Day Exploit</option>
                  <option value="DataExfiltration">Data Exfiltration</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-white/50 uppercase tracking-widest mb-1.5">Target Sectors (Comma Separated)</label>
              <input 
                type="text" 
                value={targetSectors} 
                onChange={e => setTargetSectors(e.target.value)} 
                className="w-full bg-black/50 border border-white/10 rounded px-3 py-2 text-white outline-none focus:border-[#6C63FF]" 
              />
            </div>
          </div>

          <div className="border-t border-white/5 pt-5">
            <label className="flex items-center gap-2 text-[10px] text-white/50 uppercase tracking-widest mb-4">
              <Activity className="w-3.5 h-3.5 text-[#00E5FF]" /> Severity Distribution (%)
            </label>
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block text-[9px] text-[#FF4D6D] uppercase mb-1">Critical</label>
                <input type="number" min="0" max="100" value={severityCrit} onChange={e => setSeverityCrit(Number(e.target.value))} className="w-full bg-black/50 border border-[#FF4D6D]/30 text-[#FF4D6D] rounded px-2 py-1.5 outline-none" />
              </div>
              <div>
                <label className="block text-[9px] text-[#FF9F43] uppercase mb-1">High</label>
                <input type="number" min="0" max="100" value={severityHigh} onChange={e => setSeverityHigh(Number(e.target.value))} className="w-full bg-black/50 border border-[#FF9F43]/30 text-[#FF9F43] rounded px-2 py-1.5 outline-none" />
              </div>
              <div>
                <label className="block text-[9px] text-[#00E5FF] uppercase mb-1">Medium</label>
                <input type="number" min="0" max="100" value={severityMed} onChange={e => setSeverityMed(Number(e.target.value))} className="w-full bg-black/50 border border-[#00E5FF]/30 text-[#00E5FF] rounded px-2 py-1.5 outline-none" />
              </div>
              <div>
                <label className="block text-[9px] text-white/40 uppercase mb-1">Low</label>
                <input type="number" min="0" max="100" value={severityLow} onChange={e => setSeverityLow(Number(e.target.value))} className="w-full bg-black/50 border border-white/20 text-white/70 rounded px-2 py-1.5 outline-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5 bg-black/40">
          <button onClick={onClose} className="px-4 py-2 text-xs uppercase text-white/50 hover:text-white transition-colors">
            Cancel
          </button>
          <button 
            onClick={handleSave} 
            disabled={!name}
            className="flex items-center gap-2 px-5 py-2 bg-[#6C63FF]/20 hover:bg-[#6C63FF]/40 text-[#6C63FF] border border-[#6C63FF]/50 rounded text-xs uppercase font-bold tracking-widest disabled:opacity-50 transition-all"
          >
            <Save className="w-3.5 h-3.5" /> Save Scenario
          </button>
        </div>
      </div>
    </div>
  );
}
