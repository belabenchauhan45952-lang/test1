import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { nanoid } from "nanoid";
import bcrypt from "bcryptjs";
import { knex } from "./knex.js";
import { migrate } from "./migrate.js";
import { seedTemplates } from "../services/templates.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "seed-data.json"), "utf8"));

async function run() {
  await migrate();

  const count = await knex("people").count({ c: "*" }).first();
  if (Number(count.c) > 0) {
    console.log("Directory already seeded, skipping people. Ensuring config and users exist.");
  } else {
    for (const camp of seed.campuses) {
      await knex("campuses").insert({ id: camp.id, name: camp.name, sort: 0 });
      let si = 0;
      for (const sec of camp.sections) {
        await knex("sections").insert({ id: sec.id, campus_id: camp.id, name: sec.name, sort: si++ });
        let pi = 0;
        for (const p of sec.people) {
          await knex("people").insert({
            id: p.id, section_id: sec.id, name: p.name, role: p.role || null,
            designation: p.designation || null, institute: p.institute || null,
            mobile: p.mobile || null, email: p.email || null, status: p.status || "Active",
            note: p.note || null, sort: pi++,
          });
        }
      }
    }
    console.log("Directory seeded.");
  }

  // Default routing config
  const hasDefault = await knex("routing_config").where({ key: "default" }).first();
  if (!hasDefault) await knex("routing_config").insert({ key: "default", route_to: "PA" });

  // Default message templates
  await seedTemplates();

  // Seed application users for the University Office leaders + an admin + a demo PA.
  // In production, users are created on first Google sign in and role-mapped by admin.
  const office = await knex("people")
    .join("sections", "people.section_id", "sections.id")
    .where("sections.name", "University Office")
    .select("people.id", "people.name", "people.email", "people.role");

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "ceo@paruluniversity.ac.in";
  const devPass = await bcrypt.hash(process.env.SEED_DEV_PASSWORD || "changeme123", 10);

  for (const person of office) {
    if (!person.email) continue;
    const exists = await knex("users").where({ email: person.email }).first();
    if (exists) continue;
    await knex("users").insert({
      id: nanoid(), email: person.email, name: person.name,
      role: person.email === adminEmail ? "admin" : "leader",
      person_id: person.id, password_hash: devPass,
    });
  }

  // A demo PA who assists the Provost, for testing the PA experience
  const provost = office.find((o) => /provost/i.test(o.role || ""));
  if (provost) {
    const paEmail = process.env.SEED_PA_EMAIL || "pa.provost@paruluniversity.ac.in";
    if (!(await knex("users").where({ email: paEmail }).first())) {
      await knex("users").insert({
        id: nanoid(), email: paEmail, name: "PA to Provost", role: "pa",
        manages_leader_id: provost.id, password_hash: devPass,
      });
    }
  }

  const users = await knex("users").count({ c: "*" }).first();
  console.log(`Users ensured: ${users.c}. Seed complete.`);
}

run().then(() => knex.destroy()).catch((e) => { console.error(e); process.exit(1); });
