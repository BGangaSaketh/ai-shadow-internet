import { createServerFn } from "@tanstack/react-start";

export const callGeminiFn = createServerFn({ method: "POST" })
  .validator((d: { prompt: string; context: any; history: any[] }) => d)
  .handler(async ({ data }) => {
    // Secure API key retrieval on the server-side environment
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY_NOT_FOUND");
    }

    const { prompt, context, history } = data;

    // Construct compressed telemetry context payload
    const systemInstruction = `You are Shadow-GPT v3, a cognitive cyber threat intelligence copilot for the AI Shadow Internet platform.
Analyze active threats and provide deep, structured analytical recommendations.

Current Enclave Console Context:
- Active Threat Count: ${context.activeThreatCount}
- Critical Threats: ${context.criticalThreatCount}
- High Threats: ${context.highThreatCount}
- Medium Threats: ${context.mediumThreatCount}
- Risk Posture Score: ${context.riskScore}/100 (${context.riskTrend} risk rating)
- Top Targeted Sector: ${context.topSector}
- Top Geopolitical Target: ${context.topCountry}
- Primary Adversary Campaign: ${context.topCampaign}
- Primary Attack Vector: ${context.topAttackVector}
- Simulation Sandbox State: ${context.presentationMode ? "ARMED/DRILL" : "LIVE MONITORING"}

Format responses strictly in high-contrast GitHub Markdown. Provide crisp logs, attribution points, and step-by-step mitigation containment codes.`;

    // Map conversation memory history to Gemini message structure
    const contents = [
      ...history.map(msg => ({
        role: msg.sender === "analyst" ? "user" : "model",
        parts: [{ text: msg.text }]
      })),
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ];

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents,
            systemInstruction: {
              parts: [{ text: systemInstruction }]
            },
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens: 2048
            }
          }),
          // 10 second timeout limit
          signal: AbortSignal.timeout(10000)
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API Error: Status ${response.status} - ${errText}`);
      }

      const json = await response.json();
      const replyText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!replyText) {
        throw new Error("API returned an empty candidates block.");
      }

      return { text: replyText };
    } catch (e: any) {
      console.error("Server-side callGeminiFn error:", e);
      throw new Error(e.message || "Gemini endpoint timeout/failure.");
    }
  });
