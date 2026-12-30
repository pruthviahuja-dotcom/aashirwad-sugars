export type IntegrationEvent =
  | "booking.confirmation"
  | "payment.receipt"
  | "payment.reminder"
  | "rate.announcement"
  | "do.issued"
  | "dispatch.updated"
  | "delivery.confirmed";

export interface NotificationAdapter {
  send(channel: "email" | "whatsapp", recipient: string, subject: string, body: string): Promise<{sent: boolean; reason?: string}>;
}

export class AdapterNotificationService implements NotificationAdapter {
  async send(channel: "email" | "whatsapp", _recipient: string, _subject: string, _body: string) {
    void _recipient;
    void _subject;
    void _body;
    if (channel === "whatsapp") {
      if (!process.env.WHATSAPP_API_URL || !process.env.WHATSAPP_API_TOKEN) {
        return { sent: false, reason: "WhatsApp credentials are not configured" };
      }
    } else if (!process.env.SMTP_HOST) {
      return { sent: false, reason: "SMTP credentials are not configured" };
    }
    return { sent: false, reason: "Provider client intentionally disabled until credentials are configured" };
  }
}
