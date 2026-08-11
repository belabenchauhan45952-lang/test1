import { knex } from "../db/knex.js";

/**
 * Editable message templates. Admins edit the subject/body from the web app.
 * Placeholders use {{name}} and are filled at send time from the meeting.
 * Available placeholders: attendeeName, subject, when, venue, host, notes,
 *   acceptUrl, changeUrl, viewUrl
 */
export const PLACEHOLDERS = ["attendeeName", "subject", "when", "venue", "host", "notes", "acceptUrl", "changeUrl", "viewUrl"];

export const DEFAULT_TEMPLATES = [
  {
    key: "invite_email",
    channel: "email",
    label: "Meeting invitation (email)",
    subject: "Meeting: {{subject}}",
    body:
`Dear {{attendeeName}},

A meeting has been scheduled.

When: {{when}}
Venue: {{venue}}
Convened by: {{host}}
{{notes}}

Please confirm your attendance using the buttons below.`,
  },
  {
    key: "invite_whatsapp",
    channel: "whatsapp",
    label: "Meeting invitation (WhatsApp)",
    subject: null,
    body:
`Dear {{attendeeName}}, a meeting has been scheduled.
Subject: {{subject}}
When: {{when}}
Venue: {{venue}}
Convened by: {{host}}
Reply ACCEPT to confirm or CHANGE to reschedule.`,
  },
];

// Ensure defaults exist (called from seed). Never overwrites edited rows.
export async function seedTemplates() {
  for (const t of DEFAULT_TEMPLATES) {
    const exists = await knex("templates").where({ key: t.key }).first();
    if (!exists) await knex("templates").insert(t);
  }
}

export async function getTemplate(key) {
  const row = await knex("templates").where({ key }).first();
  if (row) return row;
  return DEFAULT_TEMPLATES.find((t) => t.key === key) || null;
}

// Replace {{placeholder}} tokens; unknown tokens are left blank.
export function render(text, vars) {
  return String(text || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ""));
}
