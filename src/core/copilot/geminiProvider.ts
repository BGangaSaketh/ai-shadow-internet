import { AIContext, AIProvider, AIProviderResponse, ConversationMemory, Intent } from "./copilotTypes";
import { RuleBasedProvider } from "./responseGenerator";
import { callGeminiFn } from "./geminiServer";

export class GeminiProvider implements AIProvider {
  private fallback = new RuleBasedProvider();

  async generate(
    context: AIContext,
    intent: Intent,
    memory: ConversationMemory
  ): Promise<AIProviderResponse> {
    const messages = memory.messages || [];
    const lastMessageText = messages.length > 0 ? messages[messages.length - 1].text : "";

    try {
      // Clean up messages array history context to avoid large payloads
      const historyPayload = messages.slice(-5).map(m => ({
        sender: m.sender,
        text: m.text.length > 800 ? m.text.slice(0, 800) + " [truncated]" : m.text
      }));

      // Call secure server function
      const res = await callGeminiFn({
        data: {
          prompt: lastMessageText,
          context,
          history: historyPayload,
        }
      });

      const logs = [
        `[PIPELINE] Selected Provider: Gemini Flash v1.5 API`,
        `[CONTEXT] Transmitted compressed live telemetry context payload.`,
        `[INTENT] Classified operational request: ${intent.type}.`,
        `[RESPONSE] Source: Gemini Analysis AI Node.`
      ];

      return {
        text: res.text,
        reasoningLogs: logs
      };
    } catch (err: any) {
      console.warn("Gemini API invocation failed. Falling back to local Rule-Based engine:", err);
      
      const fallbackRes = await this.fallback.generate(context, intent, memory);
      
      const logs = [
        `[WARNING] Gemini API failed: ${err.message || "Endpoint connection timeout"}.`,
        `[FALLBACK] Initialized local Rule-Based fallback reasoning engine.`,
        ...fallbackRes.reasoningLogs
      ];

      return {
        text: fallbackRes.text + "\n\n*⚠️ Warning: Response generated using local fallback provider due to server API handshake timeout.*",
        reasoningLogs: logs
      };
    }
  }
}
