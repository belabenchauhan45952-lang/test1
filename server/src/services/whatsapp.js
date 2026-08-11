import { config } from "../config.js";

// Normalise an Indian mobile number to E.164 digits without +
export function waNumber(raw) {
  const d = String(raw || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.length === 10) return "91" + d;
  if (d.length === 11 && d.startsWith("0")) return "91" + d.slice(1);
  return d;
}

/**
 * Send a meeting invitation via an approved WhatsApp template.
 * The template (default name "meeting_invite") should be created in Meta
 * Business Manager with body variables in this order:
 *   {{1}} attendee name  {{2}} subject  {{3}} when  {{4}} venue  {{5}} host
 * and two quick reply buttons: "Accept" and "Request reschedule".
 * Button payloads are configured to carry the RSVP token so the webhook
 * can map a reply back to the right attendee.
 */
export async function sendInvite({ toMobile, attendeeName, subject, when, venue, host, token }) {
  if (!config.whatsapp.enabled || !config.whatsapp.token) {
    return { skipped: true, reason: "whatsapp_not_configured" };
  }
  const to = waNumber(toMobile);
  if (!to) return { skipped: true, reason: "no_mobile" };

  const url = `https://graph.facebook.com/${config.whatsapp.apiVersion}/${config.whatsapp.phoneNumberId}/messages`;
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: config.whatsapp.templateInvite,
      language: { code: "en" },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: attendeeName || "Sir/Ma'am" },
            { type: "text", text: subject },
            { type: "text", text: when },
            { type: "text", text: venue || "To be confirmed" },
            { type: "text", text: host },
          ],
        },
        // Quick reply buttons carry the RSVP token as payload
        { type: "button", sub_type: "quick_reply", index: "0", parameters: [{ type: "payload", payload: `ACCEPT:${token}` }] },
        { type: "button", sub_type: "quick_reply", index: "1", parameters: [{ type: "payload", payload: `CHANGE:${token}` }] },
      ],
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.whatsapp.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, status: res.status, error: json };
  return { ok: true, id: json.messages?.[0]?.id };
}

// Meta webhook verification handshake (GET)
export function verifyWebhook(query) {
  const mode = query["hub.mode"];
  const token = query["hub.verify_token"];
  const challenge = query["hub.challenge"];
  if (mode === "subscribe" && token === config.whatsapp.verifyToken) return challenge;
  return null;
}

// Parse an inbound webhook body into { token, decision } for button replies
export function parseInboundReply(body) {
  try {
    const change = body.entry?.[0]?.changes?.[0]?.value;
    const msg = change?.messages?.[0];
    if (!msg) return null;
    // Quick reply button
    const payload = msg.button?.payload || msg.interactive?.button_reply?.id;
    if (payload && /^(ACCEPT|CHANGE):/.test(payload)) {
      const [kind, token] = payload.split(":");
      return { token, decision: kind === "ACCEPT" ? "Accepted" : "Change requested", from: msg.from };
    }
    // Free text fallback: "ACCEPT" / "CHANGE"
    const text = (msg.text?.body || "").trim().toUpperCase();
    if (text === "ACCEPT") return { decision: "Accepted", from: msg.from, freeText: true };
    if (text === "CHANGE" || text === "RESCHEDULE") return { decision: "Change requested", from: msg.from, freeText: true };
    return null;
  } catch {
    return null;
  }
}
