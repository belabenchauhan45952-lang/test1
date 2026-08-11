import { Router } from "express";
import { loginWithGoogle, loginWithPassword, requireAuth } from "../middleware/auth.js";
import { integrationStatus } from "../config.js";

const r = Router();

// Web app sends the Google ID token here after Google Sign In
r.post("/google", async (req, res) => {
  try {
    const { idToken } = req.body;
    const out = await loginWithGoogle(idToken);
    res.json(out);
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
});

// Password fallback (seeded internal users) when Google is not set up
r.post("/password", async (req, res) => {
  try {
    const { email, password } = req.body;
    const out = await loginWithPassword(email, password);
    res.json(out);
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
});

r.get("/me", requireAuth, (req, res) => res.json({ user: req.user }));
r.get("/status", (req, res) => res.json({ integrations: integrationStatus() }));

export default r;
