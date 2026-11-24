export const DELIVERY_OUTCOMES = ["sent", "delivered", "failed"] as const;

export type DeliveryOutcome = (typeof DELIVERY_OUTCOMES)[number];

const STATUS_TO_OUTCOME: Record<string, DeliveryOutcome> = {
  queued: "sent",
  accepted: "sent",
  sending: "sent",
  sent: "sent",
  deferred: "sent",

  delivered: "delivered",
  read: "delivered",
  opened: "delivered",
  clicked: "delivered",
  unsubscribed: "delivered",
  spamReport: "delivered",

  failed: "failed",
  undelivered: "failed",
  bounced: "failed",
  blocked: "failed",
};

export function deliveryOutcomeForStatus(
  status: string | null | undefined,
): DeliveryOutcome | null {
  if (!status) return null;
  return STATUS_TO_OUTCOME[status] ?? null;
}
