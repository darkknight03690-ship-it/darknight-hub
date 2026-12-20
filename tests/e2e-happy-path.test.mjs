import { test } from "node:test";
import assert from "node:assert/strict";
import { localKeys, rest, createUser, signIn, sql, uniqueEmail, readJson } from "./helpers.mjs";

const keys = localKeys();

test("happy path: sign-in, submit toolkit with file, approve, adapt, lantern, reply", async () => {
  const author = await createUser(keys, uniqueEmail("author"));
  const member = await createUser(keys, uniqueEmail("adapter"));
  const admin = await createUser(keys, uniqueEmail("mod"));
  await sql(`update public.profiles set app_role = 'admin' where id = '${admin.id}'`);

  const authorSess = await signIn(keys, author.email);
  const memberSess = await signIn(keys, member.email);
  const adminSess = await signIn(keys, admin.email);
  assert.ok(authorSess.access_token);
  assert.ok(memberSess.access_token);

  const slug = "e2e-toolkit-" + Date.now();
  const createdRes = await rest(keys, "/rest/v1/toolkits", {
    method: "POST",
    token: authorSess.access_token,
    extra: { Prefer: "return=representation" },
    body: {
      slug,
      title: "E2E Night Pack",
      practice: "Transformation",
      format: "Checklist",
      sector: "Cross-sector",
      summary: "Automated happy-path toolkit.",
      overview: ["Anonymised example for tests."],
      author_id: author.id,
      status: "pending",
      governance_ack: true,
      licence: "CC BY 4.0",
      version: "1.0"
    }
  });
  const created = await readJson(createdRes);
  assert.equal(created.status, 201, created.text);
  const toolkit = created.data[0];

  const verRes = await rest(keys, "/rest/v1/toolkit_versions", {
    method: "POST",
    token: authorSess.access_token,
    extra: { Prefer: "return=representation" },
    body: {
      toolkit_id: toolkit.id,
      version: "1.0",
      note: "First version.",
      created_by: author.id
    }
  });
  const ver = await readJson(verRes);
  assert.equal(ver.status, 201, ver.text);
  const version = ver.data[0];

  const path = author.id + "/" + toolkit.id + "/notes.txt";
  const upload = await fetch(keys.url + "/storage/v1/object/toolkit-files/" + path, {
    method: "POST",
    headers: {
      apikey: keys.anon,
      Authorization: "Bearer " + authorSess.access_token,
      "Content-Type": "text/plain"
    },
    body: "Night Desk e2e file. No client-confidential material."
  });
  const uploaded = await readJson(upload);
  assert.ok(uploaded.status === 200 || uploaded.status === 201, uploaded.text);

  const fileRes = await rest(keys, "/rest/v1/toolkit_files", {
    method: "POST",
    token: authorSess.access_token,
    body: {
      toolkit_id: toolkit.id,
      version_id: version.id,
      name: "notes.txt",
      file_type: "text/plain",
      size_label: "1 KB",
      storage_path: path
    }
  });
  assert.equal((await readJson(fileRes)).status, 201);

  const approve = await rest(keys, "/rest/v1/rpc/approve_toolkit", {
    method: "POST",
    token: adminSess.access_token,
    extra: { Prefer: "return=representation" },
    body: { p_id: toolkit.id, p_status: "approved" }
  });
  assert.equal((await readJson(approve)).status, 200);

  const publicRow = await rest(keys, "/rest/v1/toolkits?slug=eq." + slug + "&select=status,adapts,lanterns");
  assert.equal((await publicRow.json())[0].status, "approved");

  const adapted = await rest(keys, "/rest/v1/rpc/adapt_toolkit", {
    method: "POST",
    token: memberSess.access_token,
    extra: { Prefer: "return=representation" },
    body: { source_slug: slug }
  });
  const adaptedBody = await readJson(adapted);
  assert.equal(adaptedBody.status, 200, adaptedBody.text);
  const copy = adaptedBody.data;
  assert.equal(copy.status, "personal");
  assert.equal(copy.parent_id, toolkit.id);
  assert.equal(copy.author_id, member.id);

  const lantern = await rest(keys, "/rest/v1/rpc/light_lantern", {
    method: "POST",
    token: memberSess.access_token,
    body: { p_target_type: "toolkit", p_target_id: toolkit.id }
  });
  assert.equal((await readJson(lantern)).status, 200);

  const reply = await rest(keys, "/rest/v1/replies", {
    method: "POST",
    token: memberSess.access_token,
    extra: { Prefer: "return=representation" },
    body: {
      toolkit_id: toolkit.id,
      author_id: member.id,
      body: "Used the adapted copy. The decisions slide is the one that matters."
    }
  });
  assert.equal((await readJson(reply)).status, 201);

  const after = await rest(keys, "/rest/v1/toolkits?slug=eq." + slug + "&select=adapts,lanterns");
  const counts = (await after.json())[0];
  assert.ok(counts.adapts >= 1);
  assert.ok(counts.lanterns >= 1);

  const activity = await rest(keys, "/rest/v1/activity_events?user_id=eq." + member.id + "&select=kind&order=created_at.desc", {
    token: memberSess.access_token
  });
  const kinds = (await activity.json()).map((r) => r.kind);
  assert.ok(kinds.includes("adapt") || kinds.includes("toolkit"));
  assert.ok(kinds.includes("lantern"));
  assert.ok(kinds.includes("reply"));
});
