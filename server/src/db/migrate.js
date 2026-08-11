import { knex } from "./knex.js";

/**
 * Idempotent schema creation. Runs on `npm run migrate`.
 * Works on both sqlite (dev) and postgres (prod).
 */
export async function migrate() {
  const has = (t) => knex.schema.hasTable(t);

  if (!(await has("campuses"))) {
    await knex.schema.createTable("campuses", (t) => {
      t.string("id").primary();
      t.string("name").notNullable();
      t.integer("sort").defaultTo(0);
    });
  }

  if (!(await has("sections"))) {
    await knex.schema.createTable("sections", (t) => {
      t.string("id").primary();
      t.string("campus_id").notNullable().references("id").inTable("campuses").onDelete("CASCADE");
      t.string("name").notNullable();
      t.integer("sort").defaultTo(0);
    });
  }

  if (!(await has("people"))) {
    await knex.schema.createTable("people", (t) => {
      t.string("id").primary();
      t.string("section_id").notNullable().references("id").inTable("sections").onDelete("CASCADE");
      t.string("name").notNullable();
      t.string("role");
      t.string("designation");
      t.string("institute");
      t.string("mobile");
      t.string("email");
      t.string("status").defaultTo("Active");
      t.text("note");
      t.integer("sort").defaultTo(0);
    });
  }

  // Application users (leaders, PAs, admins). Public requesters are NOT users.
  if (!(await has("users"))) {
    await knex.schema.createTable("users", (t) => {
      t.string("id").primary();
      t.string("email").notNullable().unique();
      t.string("name");
      t.string("role").notNullable().defaultTo("pa"); // admin | leader | pa
      t.string("person_id").references("id").inTable("people"); // link to directory person for leaders
      t.string("manages_leader_id").references("id").inTable("people"); // for PAs: which leader they assist
      t.string("password_hash"); // optional, for non Google fallback
      t.timestamp("created_at").defaultTo(knex.fn.now());
    });
  }

  if (!(await has("meetings"))) {
    await knex.schema.createTable("meetings", (t) => {
      t.string("id").primary();
      t.string("title").notNullable();
      t.string("host_id").notNullable(); // people.id
      t.string("host_name");
      t.date("date").notNullable();
      t.string("start").notNullable(); // HH:MM
      t.integer("duration_min").defaultTo(30);
      t.string("location");
      t.text("notes");
      t.boolean("needs_reschedule").defaultTo(false);
      t.boolean("from_request").defaultTo(false);
      t.string("created_by"); // users.id
      t.timestamp("created_at").defaultTo(knex.fn.now());
    });
  }

  if (!(await has("attendees"))) {
    await knex.schema.createTable("attendees", (t) => {
      t.string("id").primary();
      t.string("meeting_id").notNullable().references("id").inTable("meetings").onDelete("CASCADE");
      t.string("person_id"); // people.id, or req_* for public requesters
      t.string("name");
      t.string("mobile");
      t.string("email");
      t.string("status").defaultTo("Pending"); // Pending | Accepted | Change requested | Declined
      t.string("token"); // unique RSVP token for email/WhatsApp links
    });
  }

  if (!(await has("availability"))) {
    await knex.schema.createTable("availability", (t) => {
      t.string("id").primary();
      t.string("leader_id").notNullable(); // people.id
      t.date("from").notNullable();
      t.date("to").notNullable();
      t.string("note");
      t.string("created_by");
      t.timestamp("created_at").defaultTo(knex.fn.now());
    });
  }

  if (!(await has("requests"))) {
    await knex.schema.createTable("requests", (t) => {
      t.string("id").primary();
      t.string("requester_name").notNullable();
      t.string("requester_email").notNullable();
      t.string("leader_id").notNullable(); // people.id
      t.string("leader_name");
      t.date("date").notNullable();
      t.string("start").notNullable();
      t.string("subject").notNullable();
      t.text("reason");
      t.string("status").defaultTo("Pending"); // Pending | Approved | Declined
      t.string("routed_to").defaultTo("PA"); // PA | Leader
      t.string("meeting_id"); // set when approved
      t.timestamp("created_at").defaultTo(knex.fn.now());
    });
  }

  if (!(await has("routing_config"))) {
    await knex.schema.createTable("routing_config", (t) => {
      t.string("key").primary(); // "default" or a leader person id
      t.string("route_to").notNullable(); // PA | Leader
    });
  }

  // Editable message templates (WhatsApp + email), keyed by a stable key
  if (!(await has("templates"))) {
    await knex.schema.createTable("templates", (t) => {
      t.string("key").primary();       // e.g. invite_email, invite_whatsapp
      t.string("channel").notNullable(); // email | whatsapp
      t.string("label");                 // human name shown in admin
      t.string("subject");               // email only
      t.text("body").notNullable();      // text with {{placeholders}}
      t.timestamp("updated_at").defaultTo(knex.fn.now());
      t.string("updated_by");
    });
  }

  if (!(await has("audit_log"))) {
    await knex.schema.createTable("audit_log", (t) => {
      t.increments("id").primary();
      t.string("actor");
      t.string("action");
      t.text("detail");
      t.timestamp("at").defaultTo(knex.fn.now());
    });
  }

  console.log("Migration complete.");
}

// Allow running directly: node src/db/migrate.js
if (import.meta.url === `file://${process.argv[1]}`) {
  migrate().then(() => knex.destroy()).catch((e) => { console.error(e); process.exit(1); });
}
