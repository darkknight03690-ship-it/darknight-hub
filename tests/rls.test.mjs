import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localKeys, rest, createUser, signIn, sql, uniqueEmail } from "./helpers.mjs";

const keys = localKeys();

test("config.js ships placeholders only", () => {
  const src = readFileSync(new URL("../config.js", import.meta.url), "utf8");
  assert.match(src, /supabaseUrl:\s*""/);
  assert.match(src, /supabaseAnonKey:\s*""/);
  assert.doesNotMatch(src, /service_role|SERVICE_ROLE|sb_secret_/);
});

test("related-toolkit embed is unambiguous for PostgREST", async () => {
  const res = await rest(
    keys,
    "/rest/v1/toolkits?slug=eq.steerco-pack&select=slug,related:toolkit_related!toolkit_id(related:toolkits!related_id(slug))"
  );
  assert.equal(res.status, 200);
  const rows = await res.json();
  assert.equal(rows[0].slug, "steerco-pack");
  assert.ok(Array.isArray(rows[0].related));
  assert.ok(rows[0].related.length >= 1);
});

test("anon reads approved toolkits and not pending ones", async () => {
  const listed = await rest(keys, "/rest/v1/toolkits?select=slug,status");
  assert.equal(listed.status, 200);
  const rows = await listed.json();
  assert.ok(rows.length >= 13);
  assert.ok(rows.every((r) => r.status === "approved"));
});

test("anon cannot insert a toolkit", async () => {
  const res = await rest(keys, "/rest/v1/toolkits", {
    method: "POST",
    body: {
      slug: "anon-should-fail",
      title: "Nope",
      practice: "Strategy",
      format: "Excel",
      sector: "Cross-sector",
      summary: "anon insert",
      author_id: "a1111111-1111-4111-8111-111111111111",
      status: "pending",
      governance_ack: true
    }
  });
  assert.notEqual(res.status, 201);
});

test("member can insert pending toolkit; other members cannot see it; admin can", async () => {
  const member = await createUser(keys, uniqueEmail("member"));
  const other = await createUser(keys, uniqueEmail("other"));
  const admin = await createUser(keys, uniqueEmail("admin"));
  await sql(`update public.profiles set app_role = 'admin' where id = '${admin.id}'`);

  const memberSession = await signIn(keys, member.email);
  const otherSession = await signIn(keys, other.email);
  const adminSession = await signIn(keys, admin.email);

  const slug = "pending-" + Date.now();
  const ins = await rest(keys, "/rest/v1/toolkits", {
    method: "POST",
    token: memberSession.access_token,
    extra: { Prefer: "return=representation" },
    body: {
      slug,
      title: "Pending toolkit",
      practice: "Strategy",
      format: "Checklist",
      sector: "Cross-sector",
      summary: "Should stay in the queue.",
      author_id: member.id,
      status: "pending",
      governance_ack: true
    }
  });
  const insBody = await ins.text();
  assert.equal(ins.status, 201, insBody);
  const created = JSON.parse(insBody)[0];

  const asAnon = await rest(keys, "/rest/v1/toolkits?slug=eq." + slug + "&select=id");
  assert.equal((await asAnon.json()).length, 0);

  const asOther = await rest(keys, "/rest/v1/toolkits?slug=eq." + slug + "&select=id", {
    token: otherSession.access_token
  });
  assert.equal((await asOther.json()).length, 0);

  const asOwner = await rest(keys, "/rest/v1/toolkits?slug=eq." + slug + "&select=id,status", {
    token: memberSession.access_token
  });
  assert.equal((await asOwner.json()).length, 1);

  const asAdmin = await rest(keys, "/rest/v1/toolkits?slug=eq." + slug + "&select=id,status", {
    token: adminSession.access_token
  });
  assert.equal((await asAdmin.json()).length, 1);

  const steal = await rest(keys, "/rest/v1/rpc/approve_toolkit", {
    method: "POST",
    token: otherSession.access_token,
    body: { p_id: created.id, p_status: "approved" }
  });
  assert.ok(steal.status >= 400);

  const ok = await rest(keys, "/rest/v1/rpc/approve_toolkit", {
    method: "POST",
    token: adminSession.access_token,
    extra: { Prefer: "return=representation" },
    body: { p_id: created.id, p_status: "approved" }
  });
  const okBody = await ok.text();
  assert.equal(ok.status, 200, okBody);

  const publicNow = await rest(keys, "/rest/v1/toolkits?slug=eq." + slug + "&select=status");
  const pubRows = await publicNow.json();
  assert.equal(pubRows[0].status, "approved");
});

test("member cannot escalate to admin via profile update", async () => {
  const member = await createUser(keys, uniqueEmail("escalate"));
  const session = await signIn(keys, member.email);
  const res = await rest(keys, "/rest/v1/profiles?id=eq." + member.id, {
    method: "PATCH",
    token: session.access_token,
    body: { app_role: "admin" }
  });
  assert.ok(res.status >= 400);
  const check = await rest(keys, "/rest/v1/profiles?id=eq." + member.id + "&select=app_role", {
    token: session.access_token
  });
  const rows = await check.json();
  assert.equal(rows[0].app_role, "member");
});

test("lantern unique per member and requires sign-in", async () => {
  const member = await createUser(keys, uniqueEmail("lantern"));
  const session = await signIn(keys, member.email);
  const tk = await rest(keys, "/rest/v1/toolkits?slug=eq.steerco-pack&select=id");
  const id = (await tk.json())[0].id;

  const anonLit = await rest(keys, "/rest/v1/rpc/light_lantern", {
    method: "POST",
    body: { p_target_type: "toolkit", p_target_id: id }
  });
  assert.ok(anonLit.status >= 400);

  const first = await rest(keys, "/rest/v1/rpc/light_lantern", {
    method: "POST",
    token: session.access_token,
    body: { p_target_type: "toolkit", p_target_id: id }
  });
  assert.equal(first.status, 200, await first.text().catch(function () { return String(first.status); }));

  const again = await rest(keys, "/rest/v1/rpc/light_lantern", {
    method: "POST",
    token: session.access_token,
    body: { p_target_type: "toolkit", p_target_id: id }
  });
  assert.equal(again.status, 200);
});

test("member cannot publish an insight", async () => {
  const member = await createUser(keys, uniqueEmail("writer"));
  const session = await signIn(keys, member.email);
  const res = await rest(keys, "/rest/v1/insights", {
    method: "POST",
    token: session.access_token,
    body: {
      slug: "should-fail-" + Date.now(),
      title: "Not allowed",
      author_id: member.id,
      tag: "Strategy",
      excerpt: "nope",
      status: "published"
    }
  });
  assert.ok(res.status >= 400);
});
