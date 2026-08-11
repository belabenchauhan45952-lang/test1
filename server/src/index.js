import express from "express";
import cors from "cors";
import { config, integrationStatus } from "./config.js";
import { knex } from "./db/knex.js";
import { migrate } from "./db/migrate.js";
import { seedTemplates } from "./services/templates.js";

import authRoutes from "./routes/auth.js";
import directoryRoutes from "./routes/directory.js";
import meetingRoutes from "./routes/meetings.js";
import availabilityRoutes from "./routes/availability.js";
import requestRoutes from "./routes/requests.js";
import templateRoutes from "./routes/templates.js";
import publicRoutes from "./routes/public.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.corsOrigins.includes("*") ? true : config.corsOrigins }));

  // Capture raw audio bodies for the voice endpoint before JSON parsing
  app.use((req, res, next) => {
    const ct = req.headers["content-type"] || "";
    if (req.path === "/voice/parse" && /audio\//.test(ct)) {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => { req.rawAudio = Buffer.concat(chunks); next(); });
    } else next();
  });
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", (req, res) => res.json({ ok: true, integrations: integrationStatus() }));

  app.use("/auth", authRoutes);
  app.use("/directory", directoryRoutes);
  app.use("/meetings", meetingRoutes);
  app.use("/availability", availabilityRoutes);
  app.use("/requests", requestRoutes);
  app.use("/templates", templateRoutes);
  app.use("/", publicRoutes); // public booking, rsvp, webhooks, voice

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: "server_error", detail: String(err.message || err) });
  });

  return app;
}

async function start() {
  await migrate();
  await seedTemplates();
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`PULead API listening on ${config.apiBaseUrl}`);
    console.log("Integrations:", integrationStatus());
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  start().catch((e) => { console.error(e); process.exit(1); });
}
