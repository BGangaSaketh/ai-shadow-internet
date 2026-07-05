// src/components/dashboard/CopilotTab.tsx

import React, { useState, useRef, useEffect } from "react";
import { Send, Terminal, Sparkles, Loader2, ArrowRight, Trash2, Paperclip, FileText, Info } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useCopilotStore } from "@/core/store/copilotStore";
import { buildAIContext, generateSuggestedQuestions } from "@/core/copilot";
import { toast } from "sonner";

// Dynamic CDN PDF Parser helper
async function extractTextFromPDF(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const win = window as any;
    const startExtraction = (file: File, resolve: any, reject: any) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const typedarray = new Uint8Array(e.target?.result as ArrayBuffer);
          const loadingTask = win.pdfjsLib.getDocument(typedarray);
          const pdf = await loadingTask.promise;
          let text = "";
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map((item: any) => item.str).join(" ");
            text += pageText + "\n";
          }
          resolve(text);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsArrayBuffer(file);
    };

    if (!win.pdfjsLib) {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js";
      script.onload = () => {
        win.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js";
        startExtraction(file, resolve, reject);
      };
      script.onerror = () => reject(new Error("Failed to load PDF extraction engine."));
      document.head.appendChild(script);
    } else {
      startExtraction(file, resolve, reject);
    }
  });
}

export function CopilotTab() {
  const {
    messages,
    reasoningLogs,
    isTyping,
    pipelineSteps,
    uploadedDocument,
    sendMessage,
    clearHistory,
    setUploadedDocument,
  } = useCopilotStore();

  const [inputVal, setInputVal] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compute dynamic suggested prompts based on live context
  const context = buildAIContext();
  const suggestedPrompts = uploadedDocument
    ? [
        "Compare document CVEs to current dashboard context",
        "What are the recommended playbooks for the threat actors mentioned?",
        "Summarize the target sectors identified in the document"
      ]
    : generateSuggestedQuestions(context);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    setInputVal("");
    await sendMessage(text);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. MIME and Extension Validation
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Format Denied", {
        description: "Only Threat Briefs in PDF format are supported."
      });
      return;
    }

    // 2. Maximum File Size Validation (4.5 MB)
    if (file.size > 4.5 * 1024 * 1024) {
      toast.error("File Size Exceeded", {
        description: "The selected document must be smaller than 4.5 MB."
      });
      return;
    }

    setIsParsing(true);
    toast.info("Extracting document content layers...", {
      description: `Reading metadata for ${file.name}`
    });

    try {
      const extractedText = await extractTextFromPDF(file);
      if (!extractedText.trim()) {
        throw new Error("No text content could be extracted from this PDF brief.");
      }

      setUploadedDocument({
        name: file.name,
        size: file.size,
        text: extractedText
      });

      toast.success("Threat briefing loaded", {
        description: `${file.name} context linked into Copilot.`
      });

      // Stagger auto analysis
      setTimeout(() => {
        handleSend(`Please summarize this document: "${file.name}". Identify threats, extract CVEs/IOCs, threat actors, sectors, estimate severity, recommend mitigations, and compare with current dashboard context.`);
      }, 600);
    } catch (err: any) {
      console.error("PDF Parsing Failure:", err);
      toast.error("Extraction Failed", {
        description: err.message || "Failed to process target PDF brief."
      });
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4 lg:gap-6 h-[calc(100vh-180px)] min-h-[600px] lg:h-[560px] lg:min-h-0 font-mono text-xs text-white/80 p-1">
      
      {/* Sidebar Agent Console Logs */}
      <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-black/55 p-4 flex flex-col justify-between h-[200px] shrink-0 lg:h-full gap-4">
        <div className="flex flex-col h-full overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3 text-white/40">
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5" />
              <span className="text-[10px] font-bold uppercase tracking-widest">
                Agent Reasoning Deck
              </span>
            </div>
            <button
              onClick={clearHistory}
              className="text-[9px] text-white/35 hover:text-[#FF4D6D] transition-colors flex items-center gap-1 cursor-pointer active:scale-95"
              title="Clear memory and logs"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear Log</span>
            </button>
          </div>
          <div className="flex-1 space-y-1.5 font-mono text-[9px] text-[#00E5FF]/70 leading-relaxed overflow-y-auto pr-1 cyber-scroll">
            {reasoningLogs.map((log, idx) => (
              <div key={idx} className="border-b border-white/[0.02] py-1 select-none">
                {log}
              </div>
            ))}
          </div>
        </div>

        {/* Uploaded File Meta Panel & Privacy Note */}
        <div className="space-y-2 border-t border-white/5 pt-3">
          {uploadedDocument ? (
            <div className="bg-[#00FFC8]/5 border border-[#00FFC8]/25 rounded-xl p-3 flex items-center justify-between gap-3 text-[10px]">
              <div className="flex items-center gap-2 overflow-hidden">
                <FileText className="h-4.5 w-4.5 text-[#00FFC8] shrink-0" />
                <div className="truncate">
                  <div className="text-white font-bold truncate">{uploadedDocument.name}</div>
                  <div className="text-white/40 text-[8px] font-mono mt-0.5">
                    {(uploadedDocument.size / 1024).toFixed(1)} KB | PDF Brief Context Active
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUploadedDocument(null);
                  toast.info("Brief removed", { description: "Document context deleted from Copilot cache." });
                }}
                className="text-white/30 hover:text-[#FF4D6D] p-1.5 hover:bg-white/5 rounded-md cursor-pointer transition-colors shrink-0"
                title="Remove document context"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 text-[9px] leading-normal text-white/40 text-left font-mono">
              <span className="text-white/60 font-bold block mb-1 text-[8.5px] tracking-wide">PRIVACY & CONTROL NOTICE</span>
              All uploads are processed locally inside this browser segment. Transmit briefs only when verified. Avoid submitting highly sensitive operational keys.
            </div>
          )}
          <div className="text-[8px] text-white/20 select-none text-right">
            ASI-COPILOT LAYER V3.9.1
          </div>
        </div>
      </div>

      {/* Main Terminal Chat Panel */}
      <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-black/35 flex flex-col justify-between flex-1 lg:h-full overflow-hidden relative">
        
        {/* Chat Header */}
        <div className="flex items-center justify-between border-b border-white/5 px-4 py-3 bg-black/30 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#00FFC8] animate-pulse" />
            <span className="text-[11px] font-extrabold text-white tracking-wider uppercase">
              AI Security Copilot Console
            </span>
          </div>
          <span className="flex items-center gap-1.5 text-[8px] text-[#00FFC8] tracking-wider font-bold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#00FFC8] animate-ping" />
            REASONING INFRASTRUCTURE ONLINE
          </span>
        </div>

        {/* Message History Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 cyber-scroll">
          {messages.map((m) => {
            const isCopilot = m.sender === "copilot";
            // Check if the response was fallback or api based
            const isFallback = m.text.includes("Rule-Based fallback") || m.text.includes("local fallback provider");

            return (
              <div
                key={m.id}
                className={`flex gap-3 max-w-[85%] ${
                  isCopilot ? "mr-auto" : "ml-auto flex-row-reverse"
                }`}
              >
                {/* Sender Icon */}
                <div
                  className={`h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 ${
                    isCopilot
                      ? "bg-[#00FFC8]/10 border-[#00FFC8]/25 text-[#00FFC8]"
                      : "bg-[#00E5FF]/10 border-[#00E5FF]/25 text-[#00E5FF]"
                  }`}
                >
                  {isCopilot ? <Sparkles className="h-3.5 w-3.5" /> : <Terminal className="h-3.5 w-3.5" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`rounded-2xl p-4 leading-relaxed text-[11px] border ${
                    isCopilot
                      ? "bg-white/[0.02] border-white/5 text-white/90"
                      : "bg-[#00E5FF]/5 border-[#00E5FF]/20 text-[#00E5FF]"
                  }`}
                >
                  {/* Handle block formatted replies cleanly */}
                  {isCopilot ? (
                    <div className="space-y-2 whitespace-pre-wrap select-text markdown-styling">
                      {m.text.split("```").map((chunk, index) => {
                        if (index % 2 === 1) {
                          // Code block formatting
                          const lines = chunk.trim().split("\n");
                          const lang = lines[0];
                          const code = lines.slice(1).join("\n");
                          return (
                            <pre
                              key={index}
                              className="bg-black/80 border border-white/10 rounded-xl p-3 text-[10px] text-[#00FFC8] overflow-x-auto max-w-full font-mono mt-2"
                            >
                              <code>{code}</code>
                            </pre>
                          );
                        }
                        return chunk;
                      })}
                    </div>
                  ) : (
                    <div className="select-text whitespace-pre-wrap">{m.text}</div>
                  )}

                  {/* Data Source Labels & Timestamp */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-[8.5px] mt-3 border-t border-white/5 pt-2 select-none">
                    <div className="flex gap-1.5 flex-wrap">
                      {isCopilot ? (
                        <>
                          <span className={`px-1 rounded ${isFallback ? "bg-[#FF9F43]/10 border border-[#FF9F43]/30 text-[#FF9F43]" : "bg-[#00FFC8]/10 border border-[#00FFC8]/30 text-[#00FFC8]"}`}>
                            {isFallback ? "Rule-Based Fallback" : "Gemini Analysis"}
                          </span>
                          <span className="px-1 rounded bg-[#6C63FF]/10 border border-[#6C63FF]/30 text-[#6C63FF]">
                            Dashboard Context
                          </span>
                          {uploadedDocument && (
                            <span className="px-1 rounded bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF]">
                              Uploaded Document Context
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[#00E5FF]/50 uppercase tracking-widest font-bold">OPERATOR USER</span>
                      )}
                    </div>
                    <div className={isCopilot ? "text-white/20" : "text-[#00E5FF]/40"}>
                      {m.timestamp}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Typing Indicator & Pipeline Execution Steps */}
          <AnimatePresence>
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex gap-3 max-w-[85%] mr-auto"
              >
                <div className="h-7 w-7 rounded-lg border bg-[#00FFC8]/10 border-[#00FFC8]/25 text-[#00FFC8] flex items-center justify-center shrink-0 animate-pulse">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                </div>
                <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 text-[10px] text-white/40 flex flex-col gap-3 font-mono min-w-[240px]">
                  <div className="flex items-center gap-2 font-bold text-white/70">
                    <span>COPILOT ANALYSIS PIPELINE</span>
                    <span className="flex gap-1 animate-pulse">
                      <span className="h-1 w-1 bg-white/40 rounded-full" />
                      <span className="h-1 w-1 bg-white/40 rounded-full" />
                      <span className="h-1 w-1 bg-white/40 rounded-full" />
                    </span>
                  </div>

                  {/* Visual pipeline steps */}
                  <div className="flex flex-col gap-1.5 border-t border-white/5 pt-2 text-[9px]">
                    {pipelineSteps.map((step) => (
                      <div key={step.name} className="flex items-center gap-2">
                        <span
                          className={
                            step.status === "done"
                              ? "text-[#00FFC8]"
                              : step.status === "active"
                              ? "text-[#00E5FF] animate-pulse"
                              : "text-white/20"
                          }
                        >
                          {step.status === "done" ? "✓" : step.status === "active" ? "◉" : "○"}
                        </span>
                        <span
                          className={
                            step.status === "active"
                              ? "text-[#00E5FF] font-bold"
                              : step.status === "done"
                              ? "text-white/80"
                              : "text-white/30"
                          }
                        >
                          {step.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts Grid */}
        <div className="p-3 border-t border-white/5 bg-black/20 grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
          {suggestedPrompts.slice(0, 4).map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleSend(prompt)}
              className="text-left px-3 py-2 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.04] hover:border-[#00FFC8]/30 transition-all text-[10px] font-mono text-white/60 hover:text-white shrink-0 cursor-pointer flex items-center justify-between group"
            >
              <span className="truncate mr-2">{prompt}</span>
              <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-[#00FFC8] shrink-0" />
            </button>
          ))}
        </div>

        {/* Input Form Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(inputVal);
          }}
          className="flex border-t border-white/5 px-4 py-3 bg-black/40 shrink-0 items-center gap-3"
        >
          {/* File upload connector */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,application/pdf"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isParsing}
            className="h-10 w-10 rounded-xl border border-white/10 hover:border-[#00FFC8]/30 bg-white/[0.02] hover:bg-white/[0.06] flex items-center justify-center text-white/60 hover:text-[#00FFC8] transition-all cursor-pointer shrink-0 active:scale-95 disabled:opacity-50"
            title="Upload PDF Threat Brief"
          >
            {isParsing ? <Loader2 className="h-4 w-4 animate-spin text-[#00FFC8]" /> : <Paperclip className="h-4 w-4" />}
          </button>

          <div className="relative flex-1 flex items-center">
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder={uploadedDocument ? "Query uploaded document or request mitigation codes..." : "Type tactical security query or attribute custom campaign..."}
              className="w-full rounded-xl border border-white/[0.06] bg-white/[0.02] py-3 pl-4 pr-12
                text-xs text-white placeholder-white/20 outline-none transition-all
                focus:border-[#00FFC8]/40 focus:bg-white/[0.04] focus:ring-1 focus:ring-[#00FFC8]/20"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg bg-gradient-to-r from-[#00E5FF] to-[#6C63FF] flex items-center justify-center text-black font-bold cursor-pointer hover:scale-[1.03] active:scale-[0.98] transition-all hover:shadow-[0_0_10px_rgba(0,229,255,0.4)]"
            >
              <Send className="h-3.5 w-3.5 ml-0.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
