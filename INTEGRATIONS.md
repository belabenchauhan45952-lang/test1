# Integration setup guide (for the developer)

Every integration is already coded and wired. Going live is configuration, not
coding: put each value in `server/.env` and restart the API. The app runs fully
without any of these, so you can turn them on one at a time and verify at
`GET /health`, which reports exactly what is active.

Order we suggest: Email first (quick win), then Google sign in, then WhatsApp,
then Sarvam and Claude for voice.

Placeholders in message wording are edited in the app (admin, Templates tab), not
in code: {{attendeeName}}, {{subject}}, {{when}}, {{venue}}, {{host}}, {{notes}},
{{acceptUrl}}, {{changeUrl}}, {{viewUrl}}.

--------------------------------------------------------------------

## 0. Before anything

    cp server/.env.example server/.env

Set these first so links in messages point to your domain:

    API_BASE_URL=https://leadership-api.paruluniversity.ac.in
    WEB_BASE_URL=https://leadership.paruluniversity.ac.in
    CORS_ORIGINS=https://leadership.paruluniversity.ac.in
    JWT_SECRET=<long random string>
    DEV_LOGIN=false            # turn off the quick dev buttons for production
    SEED_ADMIN_EMAIL=ceo@paruluniversity.ac.in
    SEED_DEV_PASSWORD=<change this>

For the web build, set `web/.env`:

    VITE_API_URL=https://leadership-api.paruluniversity.ac.in

--------------------------------------------------------------------

## 1. Email (SMTP)

What you need: SMTP host, port, username, password, and a from address. Use the
university mail server, or a provider like Google Workspace SMTP, Amazon SES, or
similar.

Set in server/.env:

    EMAIL_ENABLED=true
    SMTP_HOST=smtp.yourprovider.com
    SMTP_PORT=587
    SMTP_SECURE=false          # true only for port 465
    SMTP_USER=your-smtp-username
    SMTP_PASS=your-smtp-password
    EMAIL_FROM=Parul University <no-reply@paruluniversity.ac.in>

How it works: on meeting create, every invitee with an email gets the invitation.
The Accept and Request reschedule buttons link to {{acceptUrl}} and {{changeUrl}},
which land on API_BASE_URL/rsvp/<token> and record the response. Nothing else to
build. Edit the wording under Templates in the app.

Verify: create a meeting with an attendee that has your email, check inbox, click
Accept, confirm the status flips in the meeting.

--------------------------------------------------------------------

## 2. Google sign in (Google for Education / Workspace)

What you need: an OAuth 2.0 Web client id.

Steps in Google Cloud Console:
1. Create or pick a project.
2. APIs and Services, Credentials, Create credentials, OAuth client ID, type Web.
3. Add your web app origin under Authorised JavaScript origins, for example
   https://leadership.paruluniversity.ac.in
4. Copy the Client ID.

Set in server/.env:

    GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
    GOOGLE_ALLOWED_DOMAIN=paruluniversity.ac.in    # optional, locks to your domain

How it works: the web app shows the Google button, gets an ID token, and posts it
to POST /auth/google. The server verifies the token with Google and issues its own
session. First time internal users are created with role pa and an admin promotes
them (leaders are auto linked if their email matches a directory person).

Note: the web app reads GOOGLE_CLIENT_ID from the API status endpoint to decide
whether to show the button. Nothing to rebuild on the web side.

Verify: open the app in an incognito window, click Sign in with Google, confirm
you land in the app.

--------------------------------------------------------------------

## 3. WhatsApp (Meta Cloud API)

What you need: a WhatsApp Business phone number id and a permanent access token
from Meta, plus one approved message template.

Steps:
1. In Meta Business Manager, set up WhatsApp Business Platform and add a phone
   number. Note the Phone number ID and generate a permanent token.
2. Create a message template named meeting_invite, category Utility, language
   English. Body with five variables in this exact order:
       Dear {{1}}, a meeting has been scheduled.
       Subject: {{2}}
       When: {{3}}
       Venue: {{4}}
       Convened by: {{5}}
   Add two quick reply buttons: "Accept" and "Request reschedule".
   (Use the wording shown in the app under Templates, WhatsApp, as your guide.)
3. Configure the webhook to point at:
       Callback URL: {API_BASE_URL}/webhooks/whatsapp
       Verify token: the value of WHATSAPP_VERIFY_TOKEN below
   Subscribe to the messages field.

Set in server/.env:

    WHATSAPP_ENABLED=true
    WHATSAPP_TOKEN=<permanent token>
    WHATSAPP_PHONE_NUMBER_ID=<phone number id>
    WHATSAPP_VERIFY_TOKEN=pulead-verify         # any string, must match Meta
    WHATSAPP_TEMPLATE_INVITE=meeting_invite
    WHATSAPP_API_VERSION=v20.0

How it works: on meeting create, invitees with a mobile get the template message.
The two buttons carry the RSVP token as payload; when the recipient taps one, Meta
calls the webhook and the server updates that person's status automatically. The
number is normalised to 91XXXXXXXXXX. Free text ACCEPT or CHANGE replies also work.

Important about wording: Meta requires the template text to be pre approved, so the
automated send always uses the approved template. The editable WhatsApp text in the
app drives the tappable wa.me link and is your source wording to register at Meta;
keep the two in sync.

Verify: send yourself an invite, tap Accept in WhatsApp, confirm the status updates
in the meeting.

--------------------------------------------------------------------

## 4. Sarvam (voice transcription)

What you need: a Sarvam API key. Saaras handles Gujarati, Hindi and English
including code mixed speech.

Set in server/.env:

    SARVAM_ENABLED=true
    SARVAM_API_KEY=<your key>
    SARVAM_MODEL=saaras:v2
    SARVAM_ENDPOINT=https://api.sarvam.ai/speech-to-text-translate

How it works: the Voice screen records audio in the browser and posts it to
POST /voice/parse. The server sends the audio to Sarvam, gets text back, then
parses it into a meeting draft. Without the key, the browser dictation plus a rule
based parser is used, so the flow still works.

Cost note: roughly Rs 1.5 per minute of speech, with about Rs 1000 free credit.

--------------------------------------------------------------------

## 5. Claude (understand the spoken instruction)

What you need: an Anthropic API key.

Set in server/.env:

    CLAUDE_ENABLED=true
    ANTHROPIC_API_KEY=<your key>
    CLAUDE_MODEL=claude-sonnet-4-6

How it works: after transcription, Claude resolves who, which team, what date and
what time from the sentence into a ready draft. Without it, the rule based parser
runs (it already handles cases like "with Dhruvil, his media crew, and Kunjal at 4").

--------------------------------------------------------------------

## Go live checklist

- [ ] server/.env filled, DEV_LOGIN=false, strong JWT_SECRET and seed password
- [ ] Postgres set: DB_CLIENT=pg and DATABASE_URL (or keep SQLite for a small pilot)
- [ ] API and web behind HTTPS via your reverse proxy
- [ ] web/.env VITE_API_URL points to the public API, web rebuilt
- [ ] Email verified end to end (invite, Accept link)
- [ ] Google sign in verified, an admin promoted, dev buttons off
- [ ] WhatsApp template approved, webhook verified, a test invite and reply work
- [ ] Sarvam and Claude keys added, a voice booking works
- [ ] GET /health shows every integration you enabled as true

Rollback for any integration: set its ENABLED flag to false and restart. The app
keeps working with graceful fallbacks.
