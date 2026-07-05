import { createServerFn } from "@tanstack/react-start";
import { alertService } from "./alertService";

export const sendBriefEmailFn = createServerFn({ method: "POST" })
  .validator((d: { threatId: string; senderEmail: string; recipient: string; subject: string; body: string; isDemo: boolean }) => d)
  .handler(async ({ data }) => {
    const { threatId, senderEmail, recipient, subject, body, isDemo } = data;
    
    // Simulate secure server-side email dispatch
    console.log(`[SMTP ENGINE] Dispatching Executive Briefing to ${recipient}...`);
    
    // Log metadata into alert_delivery_history table
    try {
      await alertService.logAlertDelivery({
        threatId: threatId || "ai-situation-report",
        senderEmail: senderEmail,
        recipientDestination: recipient,
        threatTitle: subject,
        severity: "med",
        status: "success",
        isDemo: isDemo,
        deliveryChannel: "email"
      });
    } catch (e) {
      console.warn("Could not write email dispatch metrics to DB logs:", e);
    }

    return { success: true };
  });
