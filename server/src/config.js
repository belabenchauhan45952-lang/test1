import dotenv from "dotenv";
dotenv.config();

const bool = (v, d = false) => (v === undefined ? d : /^(1|true|yes)$/i.test(v));

export const config = {
  env: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "4000", 10),
  // Public base URL of THIS api, used to build RSVP links inside messages
  apiBaseUrl: process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 4000}`,
  // Public base URL of the web app (login redirects, booking page)
  webBaseUrl: process.env.WEB_BASE_URL || "http://localhost:5173",

  // Database: sqlite for local dev, postgres for production
  db: {
    client: process.env.DB_CLIENT || "sqlite3",
    // For postgres set DATABASE_URL=postgres://user:pass@host:5432/dbname
    url: process.env.DATABASE_URL || null,
    sqliteFile: process.env.SQLITE_FILE || "./data/pulead.sqlite",
  },

  jwtSecret: process.env.JWT_SECRET || "dev-insecure-change-me",
  jwtExpiry: process.env.JWT_EXPIRY || "30d",

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || null,
    // Optional: restrict internal login to a workspace domain
    allowedDomain: process.env.GOOGLE_ALLOWED_DOMAIN || null,
  },

  whatsapp: {
    enabled: bool(process.env.WHATSAPP_ENABLED, false),
    token: process.env.WHATSAPP_TOKEN || null,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || null,
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || "pulead-verify",
    // Approved template names (create these in Meta Business Manager)
    templateInvite: process.env.WHATSAPP_TEMPLATE_INVITE || "meeting_invite",
    apiVersion: process.env.WHATSAPP_API_VERSION || "v20.0",
  },

  email: {
    enabled: bool(process.env.EMAIL_ENABLED, false),
    host: process.env.SMTP_HOST || null,
    port: parseInt(process.env.SMTP_PORT || "587", 10),
    secure: bool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || null,
    pass: process.env.SMTP_PASS || null,
    from: process.env.EMAIL_FROM || "Parul University <no-reply@paruluniversity.ac.in>",
  },

  sarvam: {
    enabled: bool(process.env.SARVAM_ENABLED, false),
    apiKey: process.env.SARVAM_API_KEY || null,
    // Saaras handles Gujarati, Hindi and English including code mixed speech
    model: process.env.SARVAM_MODEL || "saaras:v2",
    endpoint: process.env.SARVAM_ENDPOINT || "https://api.sarvam.ai/speech-to-text-translate",
  },

  // Anthropic (Claude) for turning a transcript into a structured meeting
  claude: {
    enabled: bool(process.env.CLAUDE_ENABLED, false),
    apiKey: process.env.ANTHROPIC_API_KEY || null,
    model: process.env.CLAUDE_MODEL || "claude-sonnet-4-6",
  },

  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173").split(",").map((s) => s.trim()),
  // Allow a header based dev login when Google is not configured
  devLogin: bool(process.env.DEV_LOGIN, true),
};

export function integrationStatus() {
  return {
    whatsapp: config.whatsapp.enabled && !!config.whatsapp.token,
    email: config.email.enabled && !!config.email.host,
    sarvam: config.sarvam.enabled && !!config.sarvam.apiKey,
    claude: config.claude.enabled && !!config.claude.apiKey,
    google: !!config.google.clientId,
  };
}
