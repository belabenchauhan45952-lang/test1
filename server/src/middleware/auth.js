import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { nanoid } from "nanoid";
import { knex } from "../db/knex.js";
import { config } from "../config.js";

const googleClient = config.google.clientId ? new OAuth2Client(config.google.clientId) : null;

export function issueToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, personId: user.person_id, managesLeaderId: user.manages_leader_id },
    config.jwtSecret,
    { expiresIn: config.jwtExpiry }
  );
}

// Verify a Google ID token (obtained by the web app via Google Sign In),
// find or create the matching user, and issue our JWT.
export async function loginWithGoogle(idToken) {
  if (!googleClient) throw new Error("google_not_configured");
  const ticket = await googleClient.verifyIdToken({ idToken, audience: config.google.clientId });
  const payload = ticket.getPayload();
  const email = payload.email;
  if (config.google.allowedDomain && !email.endsWith("@" + config.google.allowedDomain)) {
    throw new Error("domain_not_allowed");
  }
  let user = await knex("users").where({ email }).first();
  if (!user) {
    // First time internal sign in: create as PA by default; admin promotes later.
    const person = await knex("people").where({ email }).first();
    const id = nanoid();
    await knex("users").insert({
      id, email, name: payload.name, role: person ? "leader" : "pa",
      person_id: person?.id || null,
    });
    user = await knex("users").where({ id }).first();
  }
  return { token: issueToken(user), user: publicUser(user) };
}

// Password login fallback (seeded users) for environments without Google.
export async function loginWithPassword(email, password) {
  const user = await knex("users").where({ email }).first();
  if (!user || !user.password_hash) throw new Error("invalid_credentials");
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw new Error("invalid_credentials");
  return { token: issueToken(user), user: publicUser(user) };
}

export function publicUser(u) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, personId: u.person_id, managesLeaderId: u.manages_leader_id };
}

// Express middleware: require a valid JWT
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  // Optional dev login: X-Dev-User: email (only when DEV_LOGIN=true and no Google)
  if (!token && config.devLogin) {
    const devEmail = req.headers["x-dev-user"];
    if (devEmail) {
      return knex("users").where({ email: devEmail }).first().then((u) => {
        if (!u) return res.status(401).json({ error: "dev_user_not_found" });
        req.user = publicUser(u); next();
      }).catch(() => res.status(401).json({ error: "auth_failed" }));
    }
  }

  if (!token) return res.status(401).json({ error: "unauthenticated" });
  try {
    const claims = jwt.verify(token, config.jwtSecret);
    req.user = { id: claims.sub, email: claims.email, role: claims.role, personId: claims.personId, managesLeaderId: claims.managesLeaderId };
    next();
  } catch {
    return res.status(401).json({ error: "invalid_token" });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "unauthenticated" });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: "forbidden" });
    next();
  };
}
