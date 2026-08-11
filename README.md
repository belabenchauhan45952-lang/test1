# Parul University Leadership Directory, Scheduler and Appointments

A full stack application for the University Office: a live leadership directory,
a low typing meeting scheduler with voice input, extended availability for travel,
and public appointment requests with configurable approval routing.

This repository is meant to be handed to your development team, hosted on your
own infrastructure, and connected to your own Google, WhatsApp, Sarvam, email and
Claude credentials.

## What is inside

    pulead/
      server/     Node + Express + Knex API (SQLite for dev, Postgres for prod)
      web/        React (Vite) web app that talks to the API
      docker-compose.yml   One command deploy: Postgres + API + web

## Features

Directory. Four campuses (Vadodara, Goa, Ahmedabad, Rajkot) with the University
Office, deans and principals. Admins can add, edit and remove people. Status
chips show Active, I/C, Additional Charge, Vacant and Left. The three Vice
Presidents are in the University Office and act as schedulable leaders.

Scheduler. Pick a leader, see the day, and create a meeting with almost no typing:
tap avatars and smart groups (All Deans, Media and Outreach team), tap a subject,
tap a next free slot, send. Conflicts are flagged. Every invitee gets an
invitation over WhatsApp and email with Accept and Request reschedule buttons,
and their response flows back into the meeting.

Voice. Speak an instruction ("schedule with Dhruvil today at 4, bring his media
crew, and involve Kunjal"). The browser captures speech, the server transcribes
with Sarvam and reads the instruction with Claude, and you confirm a prefilled
card. A rule based parser runs when those keys are absent, so the flow always
works.

Availability. Mark a leader out for a single day or for a date range (travelling
abroad for a week). Meetings they host in that window are flagged for the PA, and
the scheduler proposes alternative slots that skip the away dates.

Message templates. Admins edit the WhatsApp and email wording from a Templates
screen, with placeholders like {{attendeeName}}, {{subject}}, {{when}}, {{venue}}
and {{host}}, a one tap insert, a live preview with sample data, and reset to
default. No developer needed to change wording. For WhatsApp, the editable text
drives the tappable link and is the wording you register as your approved template
in Meta; the automated Cloud API send uses that approved template with the same
five fields.

Appointments. A public page lets any student, parent or visitor sign in and
request time with a leader. Each request is routed to the PA and office or to the
leader directly, configurable globally and per leader. The office approves a
request into a confirmed meeting, or declines it.

## Quick start (local, no credentials needed)

The app runs fully offline with SQLite and a dev login. No integration keys
required to click through everything.

    # 1) API
    cd server
    npm install
    npm run setup            # migrate + seed (creates data/pulead.sqlite)
    npm start                # API on http://localhost:4000

    # 2) Web (in a second terminal)
    cd web
    npm install
    npm run dev              # web on http://localhost:5173

Open http://localhost:5173 and use the quick dev sign in buttons (Admin, Leader,
PA). The public booking page is http://localhost:5173/?book=1.

Seeded logins (password login also works):
  admin  ceo@paruluniversity.ac.in      / changeme123
  leader provost@paruluniversity.ac.in  / changeme123
  pa     pa.provost@paruluniversity.ac.in / changeme123

Change these before going live (SEED_ADMIN_EMAIL, SEED_DEV_PASSWORD) and set
DEV_LOGIN=false.

## Production deploy with Docker

    cp server/.env.example server/.env     # fill in the values you have
    # edit docker-compose.yml -> web.build.args.VITE_API_URL to your API URL
    docker compose up -d --build

This starts Postgres, the API (migrations and seed run automatically on boot),
and the web app served by nginx. The API listens on 4000 and the web on 8080 by
default; put both behind your reverse proxy with TLS.

Without Docker: run the API with a process manager (pm2, systemd) after
`npm run setup`, and build the web app with `npm run build`, then serve the
`web/dist` folder from any static host or your existing web server.

## Turning on the integrations

Everything below is optional. Set the flags in server/.env and restart the API.
The web app needs no change; it reads what the server exposes.

Google sign in. Create an OAuth 2.0 Web client in Google Cloud Console, add your
web origin to the authorised origins, and set GOOGLE_CLIENT_ID (and optionally
GOOGLE_ALLOWED_DOMAIN to restrict to paruluniversity.ac.in). The web app then
shows the Google button; it sends the Google ID token to POST /auth/google, the
server verifies it and issues a session. First time internal users are created
as PA and promoted by an admin.

WhatsApp (Meta Cloud API). Set WHATSAPP_ENABLED=true, WHATSAPP_TOKEN,
WHATSAPP_PHONE_NUMBER_ID. Create an approved message template named meeting_invite
with five body variables in this order: attendee name, subject, when, venue, host,
and two quick reply buttons ("Accept", "Request reschedule"). Point your webhook
to GET/POST {API_BASE_URL}/webhooks/whatsapp and use WHATSAPP_VERIFY_TOKEN for the
handshake. Button replies map back to the right invitee automatically.

Email (SMTP). Set EMAIL_ENABLED=true and the SMTP_* values. Invitations include
Accept and Request reschedule links that land on {API_BASE_URL}/rsvp/<token>.

Sarvam (speech). Set SARVAM_ENABLED=true and SARVAM_API_KEY. Saaras handles
Gujarati, Hindi and English including code mixed speech.

Claude (instruction understanding). Set CLAUDE_ENABLED=true and ANTHROPIC_API_KEY
to have Claude resolve names, teams, dates and times from the transcript. Without
it, a rule based parser is used.

Check what is active at any time: GET {API_BASE_URL}/health.

## API reference (summary)

Auth
  POST /auth/google           { idToken } -> { token, user }
  POST /auth/password         { email, password } -> { token, user }
  GET  /auth/me               current user
  GET  /auth/status           which integrations are configured

Directory
  GET  /directory             full tree
  GET  /directory/people      flat list for pickers
  GET  /directory/leaders     University Office leaders
  GET  /directory/groups      smart groups (deans, principals, media, office)
  POST/PUT/DELETE /directory/people[/:id]   admin editing

Meetings
  GET  /meetings?date=&leaderId=   day view with conflicts
  POST /meetings                   create + dispatch invites
  POST /meetings/:id/reschedule
  POST /meetings/:id/attendee/:personId/status
  POST /meetings/:id/notify        resend invites
  DELETE /meetings/:id

Availability
  GET  /availability?leaderId=
  POST /availability               mark a date range unavailable
  DELETE /availability/:id
  POST /availability/day-out       flag a single day for the PA
  GET  /availability/proposals/:meetingId

Requests and routing
  GET  /requests                   inbox (PA sees their leader, leaders see own)
  POST /requests/:id/approve       -> creates a meeting
  POST /requests/:id/decline
  GET  /requests/config/routing
  PUT  /requests/config/routing    { key: "default"|leaderId, routeTo: PA|Leader|default }

Templates (admin)
  GET  /templates                  list email + WhatsApp templates
  PUT  /templates/:key             update subject/body
  POST /templates/:key/reset       restore default wording
  POST /templates/:key/preview     render with sample data

Public and webhooks (no auth)
  GET  /public/leaders
  POST /public/requests            create an appointment request
  GET/POST /rsvp/:token            invitee accept / reschedule page
  GET/POST /webhooks/whatsapp      Meta verification + inbound replies
  POST /voice/parse                transcribe + parse an instruction (auth)

## Data and roles

Roles are admin (full directory editing, routing), leader (own calendar and
requests), and pa (assists a specific leader). Public requesters are not accounts.
The directory seed lives in server/src/db/seed-data.json; edit it and re-run
`npm run seed` on a fresh database, or manage people through the admin UI.

## Notes

Times are stored as date plus HH:MM in the campus local time. The scheduler works
a 09:00 to 18:30 day for next free suggestions; adjust in
server/src/services/scheduling.js if needed. Switching from SQLite to Postgres is
just DB_CLIENT=pg and DATABASE_URL; the schema is created on migrate for both.
