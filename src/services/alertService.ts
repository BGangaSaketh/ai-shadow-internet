import { supabase } from "../lib/supabase";

export interface AlertLog {
  threatId: string;
  senderEmail: string;
  recipientDestination: string;
  threatTitle: string;
  severity: string;
  status: "success" | "failed";
  isDemo: boolean;
  deliveryChannel: "email";
}

export const alertService = {
  async logAlertDelivery(log: AlertLog): Promise<boolean> {
    try {
      const { error } = await supabase.from("alert_delivery_history").insert({
        threat_id: log.threatId,
        sender_email: log.senderEmail,
        recipient_destination: log.recipientDestination,
        threat_title: log.threatTitle,
        severity: log.severity,
        status: log.status,
        is_demo: log.isDemo,
        delivery_channel: log.deliveryChannel,
        sent_at: new Date().toISOString()
      });

      if (error) {
        console.warn("DB insert to alert_delivery_history failed, table may not exist:", error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.error("DB connection error logging alert:", err);
      return false;
    }
  }
};
