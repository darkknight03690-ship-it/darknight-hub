import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MIGRATION = join(ROOT, "supabase/migrations/20261209140000_desk_signups.sql");

function restHeaders(serviceKey) {
  return {
    apikey: serviceKey,
    Authorization: "Bearer " + serviceKey,
    "Content-Type": "application/json",
    Prefer: "return=representation"
  };
}

function supabaseStore(url, serviceKey) {
  const base = url.replace(/\/$/, "") + "/rest/v1";

  async function rest(path, init) {
    const response = await fetch(base + path, init);
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = { message: text }; }
    }
    if (!response.ok) {
      const err = new Error("supabase_rest_error");
      err.status = response.status;
      err.body = data;
      throw err;
    }
    return data;
  }

  return {
    kind: "supabase",
    async insertSignup(row) {
      try {
        const data = await rest("/desk_signups", {
          method: "POST",
          headers: restHeaders(serviceKey),
          body: JSON.stringify(row)
        });
        return Array.isArray(data) ? data[0] : data;
      } catch (err) {
        if (err && err.status === 409) err.code = "23505";
        throw err;
      }
    },
    async findByEmailNorm(emailNorm) {
      const q = "/desk_signups?email_norm=eq." + encodeURIComponent(emailNorm) + "&select=*";
      const data = await rest(q, { headers: restHeaders(serviceKey) });
      return Array.isArray(data) && data[0] ? data[0] : null;
    },
    async findByConfirmHash(hash) {
      const q = "/desk_signups?confirm_token_hash=eq." + encodeURIComponent(hash) + "&select=*";
      const data = await rest(q, { headers: restHeaders(serviceKey) });
      return Array.isArray(data) && data[0] ? data[0] : null;
    },
    async findByUnsubHash(hash) {
      const q = "/desk_signups?unsub_token_hash=eq." + encodeURIComponent(hash) + "&select=*";
      const data = await rest(q, { headers: restHeaders(serviceKey) });
      return Array.isArray(data) && data[0] ? data[0] : null;
    },
    async updateSignup(id, patch) {
      return this.updateSignupIf(id, {}, patch);
    },
    async updateSignupIf(id, required, patch) {
      patch.updated_at = new Date().toISOString();
      let q = "/desk_signups?id=eq." + encodeURIComponent(id);
      Object.keys(required || {}).forEach(function (key) {
        const value = required[key];
        q += "&" + encodeURIComponent(key) + "=eq." + encodeURIComponent(value == null ? "" : String(value));
      });
      const data = await rest(q, {
        method: "PATCH",
        headers: restHeaders(serviceKey),
        body: JSON.stringify(patch)
      });
      const row = Array.isArray(data) ? data[0] : data;
      return row || null;
    },
    async addRateEvent(keyType, keyHash) {
      await rest("/desk_join_rate_events", {
        method: "POST",
        headers: Object.assign(restHeaders(serviceKey), { Prefer: "return=minimal" }),
        body: JSON.stringify({ key_type: keyType, key_hash: keyHash })
      });
    },
    async countRateEvents(keyType, keyHash, sinceIso) {
      const q = "/desk_join_rate_events?key_type=eq." + encodeURIComponent(keyType) +
        "&key_hash=eq." + encodeURIComponent(keyHash) +
        "&created_at=gte." + encodeURIComponent(sinceIso) +
        "&select=id";
      const data = await rest(q, { headers: restHeaders(serviceKey) });
      return Array.isArray(data) ? data.length : 0;
    },
    async listSignups() {
      const page = 1000;
      const rows = [];
      let from = 0;
      for (;;) {
        const to = from + page - 1;
        const path = "/desk_signups?select=email,email_norm,status,created_at,confirmed_at,unsubscribed_at,last_email_at&order=created_at.desc,id.desc";
        const response = await fetch(base + path, {
          headers: Object.assign(restHeaders(serviceKey), { Range: from + "-" + to, Prefer: "return=representation" })
        });
        const text = await response.text();
        let data = [];
        if (text) {
          try { data = JSON.parse(text); } catch { data = []; }
        }
        if (!response.ok) {
          const err = new Error("supabase_rest_error");
          err.status = response.status;
          err.body = data;
          throw err;
        }
        if (Array.isArray(data)) rows.push.apply(rows, data);
        if (!Array.isArray(data) || data.length < page) break;
        from += page;
      }
      return rows;
    }
  };
}

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    email_norm: row.email_norm,
    status: row.status,
    confirm_token_hash: row.confirm_token_hash,
    confirm_expires_at: row.confirm_expires_at,
    unsub_token_hash: row.unsub_token_hash,
    created_at: row.created_at,
    updated_at: row.updated_at,
    last_email_at: row.last_email_at,
    confirmed_at: row.confirmed_at,
    unsubscribed_at: row.unsubscribed_at
  };
}

function sqlStore(query) {
  return {
    kind: "sql",
    async insertSignup(row) {
      try {
        const result = await query(
          `insert into public.desk_signups
            (email, email_norm, status, confirm_token_hash, confirm_expires_at, unsub_token_hash, last_email_at)
           values ($1,$2,$3,$4,$5,$6,$7)
           returning *`,
          [row.email, row.email_norm, row.status || "pending", row.confirm_token_hash, row.confirm_expires_at, row.unsub_token_hash, row.last_email_at]
        );
        return mapRow(result.rows[0]);
      } catch (err) {
        if (err && !err.code && /duplicate key|unique/i.test(String(err.message || ""))) err.code = "23505";
        throw err;
      }
    },
    async findByEmailNorm(emailNorm) {
      const result = await query("select * from public.desk_signups where email_norm = $1", [emailNorm]);
      return mapRow(result.rows[0]);
    },
    async findByConfirmHash(hash) {
      const result = await query("select * from public.desk_signups where confirm_token_hash = $1", [hash]);
      return mapRow(result.rows[0]);
    },
    async findByUnsubHash(hash) {
      const result = await query("select * from public.desk_signups where unsub_token_hash = $1", [hash]);
      return mapRow(result.rows[0]);
    },
    async updateSignup(id, patch) {
      return this.updateSignupIf(id, {}, patch);
    },
    async updateSignupIf(id, required, patch) {
      const entries = Object.entries(patch);
      entries.push(["updated_at", new Date().toISOString()]);
      const requiredEntries = Object.entries(required || {});
      const sets = entries.map(function (_, i) { return entries[i][0] + " = $" + (i + 2); });
      const values = [id].concat(entries.map(function (e) { return e[1]; }));
      let where = "id = $1";
      requiredEntries.forEach(function (entry) {
        values.push(entry[1]);
        where += " and " + entry[0] + " = $" + values.length;
      });
      const result = await query(
        "update public.desk_signups set " + sets.join(", ") + " where " + where + " returning *",
        values
      );
      return mapRow(result.rows[0]);
    },
    async addRateEvent(keyType, keyHash) {
      await query(
        "insert into public.desk_join_rate_events (key_type, key_hash) values ($1,$2)",
        [keyType, keyHash]
      );
    },
    async countRateEvents(keyType, keyHash, sinceIso) {
      const result = await query(
        "select count(*)::int as n from public.desk_join_rate_events where key_type = $1 and key_hash = $2 and created_at >= $3",
        [keyType, keyHash, sinceIso]
      );
      return result.rows[0].n;
    },
    async listSignups() {
      const result = await query(
        "select email, email_norm, status, created_at, confirmed_at, unsubscribed_at, last_email_at from public.desk_signups order by created_at desc, id desc"
      );
      return result.rows;
    }
  };
}

export async function createPgliteStore() {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  const sql = readFileSync(MIGRATION, "utf8");
  await db.exec(sql);
  async function query(text, params) {
    return db.query(text, params || []);
  }
  const store = sqlStore(query);
  store.kind = "pglite";
  store._db = db;
  return store;
}

export function createSupabaseStore() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not configured");
  return supabaseStore(url, key);
}

export function isUniqueConflict(err) {
  if (!err) return false;
  if (err.code === "23505") return true;
  if (err.status === 409) return true;
  const body = err.body ? JSON.stringify(err.body) : String(err.message || "");
  return /duplicate|unique/i.test(body);
}

export async function openStore(kind) {
  const chosen = kind || process.env.JOIN_STORE || (process.env.SUPABASE_URL ? "supabase" : "");
  if (chosen === "postgres") throw new Error("JOIN_STORE=postgres is not supported; use supabase or pglite");
  if (chosen === "supabase") return createSupabaseStore();
  if (chosen === "pglite") return createPgliteStore();
  throw new Error("JOIN_STORE is not configured");
}
