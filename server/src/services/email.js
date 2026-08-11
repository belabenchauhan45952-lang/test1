import nodemailer from "nodemailer";
import { config } from "../config.js";
import { getTemplate, render } from "./templates.js";

let transporter = null;
function getTransport() {
  if (!config.email.enabled || !config.email.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure,
      auth: config.email.user ? { user: config.email.user, pass: config.email.pass } : undefined,
    });
  }
  return transporter;
}

export async function sendInviteEmail({ to, attendeeName, subject, when, venue, host, notes, token }) {
  const t = getTransport();
  const acceptUrl = `${config.apiBaseUrl}/rsvp/${token}?a=accept`;
  const changeUrl = `${config.apiBaseUrl}/rsvp/${token}?a=change`;
  const viewUrl = `${config.apiBaseUrl}/rsvp/${token}`;

  // Admin editable template
  const tpl = await getTemplate("invite_email");
  const vars = { attendeeName: attendeeName || "Sir/Ma'am", subject, when, venue: venue || "To be confirmed", host, notes: notes || "", acceptUrl, changeUrl, viewUrl };
  const renderedSubject = render(tpl.subject || "Meeting: {{subject}}", vars);
  // The editable body is plain text; convert newlines to <br> and wrap in the branded shell with action buttons.
  const bodyHtml = escape(render(tpl.body, vars)).replace(/\n/g, "<br/>");

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #eee;border-radius:12px;overflow:hidden">
    <div style="background:#4A154B;color:#fff;padding:16px 20px">
      <div style="font-size:12px;opacity:.85">Meeting invitation</div>
      <div style="font-size:18px;font-weight:700;margin-top:2px">${escape(subject)}</div>
    </div>
    <div style="padding:16px 20px;color:#222;font-size:14px;line-height:1.6">
      <p>${bodyHtml}</p>
      <div style="margin:20px 0">
        <a href="${acceptUrl}" style="background:#1b7f43;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;margin-right:8px">Accept</a>
        <a href="${changeUrl}" style="background:#fff;color:#4A154B;border:1px solid #4A154B;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">Request reschedule</a>
      </div>
      <p style="font-size:12px;color:#888">Or open the invitation: <a href="${viewUrl}">${viewUrl}</a></p>
    </div>
  </div>`;

  if (!t) {
    return { skipped: true, reason: "email_not_configured", previewUrls: { acceptUrl, changeUrl, viewUrl } };
  }
  const info = await t.sendMail({ from: config.email.from, to, subject: renderedSubject, html });
  return { ok: true, id: info.messageId };
}

function escape(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
