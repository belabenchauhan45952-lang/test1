import knexLib from "knex";
import fs from "fs";
import path from "path";
import { config } from "../config.js";

let cfg;
if (config.db.client === "pg" || config.db.url) {
  cfg = {
    client: "pg",
    connection: config.db.url,
    pool: { min: 2, max: 10 },
  };
} else {
  const file = config.db.sqliteFile;
  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  cfg = {
    client: "sqlite3",
    connection: { filename: file },
    useNullAsDefault: true,
    pool: {
      afterCreate: (conn, done) => conn.run("PRAGMA foreign_keys = ON", done),
    },
  };
}

export const knex = knexLib(cfg);
export const isPg = cfg.client === "pg";
