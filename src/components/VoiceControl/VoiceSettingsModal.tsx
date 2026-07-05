import React, { useEffect, useState } from "react";
import { X, Mic2, Play, Volume2, FastForward } from "lucide-react";
import { getAvailableVoices, useSpeechStore, speechManager } from "@/core/speech";

export function VoiceSettingsModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  
  const { voiceURI, speechRate, volume, setVoiceURI, setSpeechRate, setVolume } = useSpeechStore();

  useEffect(() => {
    if (isOpen) {
      setVoices(getAvailableVoices());
      // Handle late-loading voices
      const handleVoicesChanged = () => {
        setVoices(getAvailableVoices());
      };
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = handleVoicesChanged;
      }
      return () => {
        if (typeof window !== "undefined" && window.speechSynthesis) {
          window.speechSynthesis.onvoiceschanged = null;
        }
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTest = () => {
    speechManager.speak({
      eventType: "presentation_start",
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <div className="relative w-full max-w-md bg-[#05070A] border border-[#00E5FF]/20 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#00E5FF]/[0.02]">
          <div className="flex items-center gap-3">
            <Mic2 className="w-5 h-5 text-[#00E5FF]" />
            <h2 className="text-sm font-semibold tracking-wide text-white uppercase font-mono">
              Voice Engine Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/40 hover:text-white rounded-md hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Voice Selector */}
          <div className="space-y-2">
            <label className="text-xs font-mono text-white/50 uppercase tracking-wider flex justify-between">
              <span>Synthetic Persona</span>
              <span>{voices.length} Available</span>
            </label>
            <select
              value={voiceURI || ""}
              onChange={(e) => setVoiceURI(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white/90 outline-none focus:border-[#00E5FF]/50 transition-colors cursor-pointer appearance-none"
            >
              <option value="">-- Auto Detect Natural Voice --</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} {v.default ? "(Default)" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Speed & Volume Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-xs font-mono text-white/50 uppercase tracking-wider">
                <FastForward className="w-3.5 h-3.5 text-[#00FFC8]" />
                Speech Rate
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={speechRate}
                  onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                  className="flex-1 accent-[#00FFC8]"
                />
                <span className="text-xs text-white/70 font-mono w-8">{speechRate.toFixed(1)}x</span>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-2 text-xs font-mono text-white/50 uppercase tracking-wider">
                <Volume2 className="w-3.5 h-3.5 text-[#00E5FF]" />
                Output Volume
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="flex-1 accent-[#00E5FF]"
                />
                <span className="text-xs text-white/70 font-mono w-8">{Math.round(volume * 100)}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/5 bg-black/50">
          <button
            onClick={handleTest}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-white/5 hover:bg-white/10 text-white/80 transition-colors text-xs font-mono uppercase tracking-wider border border-white/10 hover:border-white/20"
          >
            <Play className="w-3.5 h-3.5 text-[#00E5FF]" />
            Test Audio
          </button>
          
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-md bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 text-[#00E5FF] transition-colors text-xs font-mono font-bold uppercase tracking-wider border border-[#00E5FF]/20"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
