import React from "react";
import { X } from "lucide-react";

export const PLUM = "#4A154B";
export const PLUM_SOFT = "#ede7f0";

export const inp = { width: "100%", padding: "9px 11px", borderRadius: 8, border: "1px solid #e2ddd9", fontSize: 13.5, background: "#fff", boxSizing: "border-box" };
export const primaryBtn = { display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", border: "none", background: PLUM, color: "#fff", padding: "9px 15px", borderRadius: 9, fontSize: 13.5, fontWeight: 600 };
export const ghostBtn = { display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", border: "1px solid #e2ddd9", background: "#fff", color: "#6b6570", padding: "9px 15px", borderRadius: 9, fontSize: 13.5, fontWeight: 600 };
export const navBtn = { border: "1px solid #e2ddd9", background: "#fff", borderRadius: 8, width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: PLUM };
export const miniBtn = (color, ghost) => ({ display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer", border: ghost ? `1px solid ${color}33` : "none", background: ghost ? "transparent" : color, color: ghost ? color : "#fff", padding: "5px 10px", borderRadius: 7, fontSize: 12, fontWeight: 600, textDecoration: "none" });

export function Modal({ children, onClose, title, wide, overlay2 }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(28,20,30,0.45)", zIndex: overlay2 ? 60 : 50, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "5vh 16px", overflowY: "auto" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth: wide ? 640 : 460, boxShadow: "0 20px 60px rgba(0,0,0,0.25)", padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: PLUM }}>{title}</h3>
          <button onClick={onClose} style={{ border: "none", background: "#f1f0f2", borderRadius: 8, width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={17} color="#6b6570" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Chip({ children, active, onClick }) {
  return (
    <button onClick={onClick} style={{ display: "inline-flex", alignItems: "center", gap: 5, cursor: "pointer", border: "1px solid " + (active ? PLUM : "#e2ddd9"), background: active ? PLUM : "#fff", color: active ? "#fff" : "#38333b", borderRadius: 20, padding: "6px 12px", fontSize: 12.5, fontWeight: 600 }}>{children}</button>
  );
}
export function ChipLabel({ children }) {
  return <div style={{ fontSize: 11, fontWeight: 700, color: "#9a929f", textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6 }}>{children}</div>;
}
export function FieldRow({ label, children }) {
  return (
    <label style={{ display: "block" }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: "#9a929f", textTransform: "uppercase", letterSpacing: 0.4, display: "block", marginBottom: 4 }}>{label}</span>
      {children}
    </label>
  );
}
export function Tag({ children, icon, tone = "#6b6570", bg = "#f1f0f2" }) {
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: tone, background: bg, borderRadius: 6, padding: "2px 8px" }}>{icon}{children}</span>;
}

export const firstName = (n) => (n || "").replace(/^(Prof\.|Dr\.|Shri|Smt\.|Mr\.|Ms\.|Mrs\.|Capt\.?|Commander)\s*/i, "").trim().split(/\s+/)[0] || "";
export const initials = (name) => {
  const clean = (name || "").replace(/(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.|Shri|Smt\.|Capt(ain)?\.?|Commander)/gi, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (!parts.length) return "-";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// time helpers (client)
export const toMin = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + b; };
export const fmtTime = (mins) => { let h = Math.floor(mins / 60) % 24, m = mins % 60; const ap = h < 12 ? "AM" : "PM"; let hh = h % 12 || 12; return `${hh}:${String(m).padStart(2, "0")} ${ap}`; };
export const prettyDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const shiftDate = (iso, d) => { const x = new Date(iso + "T00:00:00"); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
export const todayISO = () => new Date().toISOString().slice(0, 10);

export const STATUS_STYLE = {
  "Active": { bg: "#e7f5ec", fg: "#1b7f43", dot: "#22a35a" },
  "I/C": { bg: "#eaf1fb", fg: "#2857a8", dot: "#3d78d6" },
  "Additional Charge": { bg: "#fff4e5", fg: "#a5620a", dot: "#e08a1e" },
  "Vacant": { bg: "#f1f0f2", fg: "#6b6570", dot: "#9a929f" },
  "Left": { bg: "#fdecec", fg: "#b0322b", dot: "#d94b42" },
};
export const RESP_STYLE = {
  "Pending": { bg: "#f1f0f2", fg: "#6b6570", dot: "#9a929f" },
  "Accepted": { bg: "#e7f5ec", fg: "#1b7f43", dot: "#22a35a" },
  "Change requested": { bg: "#fff4e5", fg: "#a5620a", dot: "#e08a1e" },
  "Declined": { bg: "#fdecec", fg: "#b0322b", dot: "#d94b42" },
};
export const DURATIONS = [15, 30, 45, 60, 90, 120];
export const SUBJECTS = ["Review", "One on one", "Briefing", "Approval", "Sign off", "Catch up"];
