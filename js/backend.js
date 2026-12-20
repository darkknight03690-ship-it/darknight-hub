/* Night Desk live catalogue — supabase-js ESM, no build step. */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.84.0/+esm";

export function configIsLive(c) {
  if (!c) return false;
  var url = String(c.supabaseUrl || c.url || "").trim();
  var key = String(c.supabaseAnonKey || c.anonKey || "").trim();
  if (!url || !key) return false;
  if (/YOUR_|PLACEHOLDER|changeme|example\.supabase/i.test(url + key)) return false;
  if (url.indexOf("http") !== 0) return false;
  if (key.length < 20) return false;
  return true;
}

export function siteRoot() {
  var path = location.pathname;
  var file = path.split("/").pop();
  if (file && file.indexOf(".") > -1) path = path.slice(0, path.lastIndexOf("/") + 1);
  else if (path.slice(-1) !== "/") path += "/";
  return location.origin + path;
}

export function createBackend(c) {
  return createClient(c.supabaseUrl, c.supabaseAnonKey, {
    auth: {
      persistSession: true,
      detectSessionInUrl: true,
      flowType: "pkce",
      autoRefreshToken: true
    }
  });
}

function embedOne(v) {
  if (!v) return null;
  if (Array.isArray(v)) return v[0] || null;
  return v;
}

function isoDay(v) {
  if (!v) return "";
  return String(v).slice(0, 10);
}

function isoStamp(v) {
  if (!v) return "";
  var s = String(v).replace("T", " ");
  return s.slice(0, 16);
}

function mapProfile(p, extras) {
  extras = extras || {};
  return {
    id: p.slug,
    uuid: p.id,
    name: p.name,
    role: p.role_title,
    roleTitle: p.role_title,
    base: p.base || "",
    initials: p.initials,
    bio: p.bio || "",
    practices: p.practices || [],
    lanterns: extras.lanterns || 0,
    contributions: extras.contributions || 0,
    joined: isoDay(p.joined_at),
    seed: 1,
    example: !!p.is_example,
    appRole: p.app_role,
    activity: extras.activity || []
  };
}

function mapToolkit(t) {
  var authorRow = embedOne(t.author);
  var parentRow = embedOne(t.parent);
  var author = authorRow && authorRow.slug ? authorRow.slug : t.author_slug;
  var files = (t.files || []).map(function (f) {
    return {
      name: f.name,
      type: f.file_type || f.type || "",
      size: f.size_label || f.size || "",
      path: f.storage_path || null,
      url: f.url || null
    };
  });
  var versions = (t.versions || []).slice().sort(function (a, b) {
    return String(b.created_at) < String(a.created_at) ? -1 : 1;
  }).map(function (v) {
    return { v: v.version, date: isoDay(v.created_at), note: v.note || "" };
  });
  var contributors = (t.contributors || []).map(function (row) {
    if (typeof row === "string") return row;
    return (row.profile && row.profile.slug) || row.slug;
  }).filter(Boolean);
  var related = (t.related || []).map(function (row) {
    if (typeof row === "string") return row;
    return (row.related && row.related.slug) || row.slug;
  }).filter(Boolean);
  return {
    id: t.slug,
    uuid: t.id,
    title: t.title,
    practice: t.practice,
    format: t.format,
    sector: t.sector,
    summary: t.summary,
    overview: t.overview && t.overview.length ? t.overview : [t.summary],
    version: t.version,
    updated: isoDay(t.updated_at),
    licence: t.licence,
    lanterns: t.lanterns || 0,
    adapts: t.adapts || 0,
    author: author,
    contributors: contributors.length ? contributors : (author ? [author] : []),
    files: files,
    versions: versions.length ? versions : [{ v: t.version, date: isoDay(t.updated_at), note: "Current version." }],
    related: related,
    parent: parentRow && parentRow.slug ? parentRow.slug : (t.parent_slug || null),
    status: t.status,
    example: !!t.is_example,
    thread: t.thread || []
  };
}

export async function signToolkitFiles(sb, toolkit) {
  if (!toolkit || !toolkit.files) return toolkit;
  var files = toolkit.files;
  var signed = await Promise.all(files.map(function (f) {
    if (!f.path) return Promise.resolve(f);
    return sb.storage.from("toolkit-files").createSignedUrl(f.path, 3600).then(function (res) {
      var copy = Object.assign({}, f);
      if (res.data && res.data.signedUrl) copy.url = res.data.signedUrl;
      return copy;
    });
  }));
  toolkit.files = signed;
  return toolkit;
}

export async function loadCatalogue(sb) {
  var sessionRes = await sb.auth.getSession();
  var session = sessionRes.data && sessionRes.data.session;
  var uid = session && session.user ? session.user.id : null;

  var results = await Promise.all([
    sb.from("practices").select("name").order("sort_order"),
    sb.from("formats").select("name").order("sort_order"),
    sb.from("sectors").select("name").order("sort_order"),
    sb.from("profiles").select("id, slug, name, role_title, base, initials, bio, practices, app_role, is_example, joined_at"),
    sb.from("toolkits").select("id, slug, title, practice, format, sector, summary, overview, version, licence, lanterns, adapts, updated_at, is_example, status, author_id, parent_id, author:profiles!author_id (id, slug), parent:toolkits!parent_id (slug), files:toolkit_files (name, file_type, size_label, storage_path), versions:toolkit_versions (version, note, created_at), contributors:toolkit_contributors (profile:profiles (slug)), related:toolkit_related!toolkit_id (related:toolkits!related_id (slug))"),
    sb.from("insights").select("id, slug, title, author_id, published_at, read_label, tag, excerpt, body, checklist, is_example, author:profiles!author_id (slug)").eq("status", "published").order("published_at", { ascending: false }),
    sb.from("publications").select("id, slug, pub_type, title, author_id, year, pages, summary, storage_path, is_example, author:profiles!author_id (slug)").eq("status", "published").order("year", { ascending: false }),
    sb.from("discussions").select("id, slug, title, channel, author_id, lanterns, replies, last_reply_at, toolkit_id, is_example, author:profiles!author_id (slug)").order("last_reply_at", { ascending: false }),
    sb.from("replies").select("id, discussion_id, toolkit_id, author_id, body, created_at, author:profiles!author_id (slug)").order("created_at", { ascending: true }),
    sb.from("activity_events").select("user_id, created_at").order("created_at", { ascending: false }).limit(20000)
  ]);

  for (var i = 0; i < results.length; i++) {
    if (results[i].error) throw results[i].error;
  }

  var practices = results[0].data.map(function (r) { return r.name; });
  var formats = results[1].data.map(function (r) { return r.name; });
  var sectors = results[2].data.map(function (r) { return r.name; });
  var profileRows = results[3].data || [];
  var toolkitRows = results[4].data || [];
  var insightRows = results[5].data || [];
  var pubRows = results[6].data || [];
  var discussionRows = results[7].data || [];
  var replyRows = results[8].data || [];
  var activityRows = results[9].data || [];

  var activityByUser = {};
  activityRows.forEach(function (e) {
    if (!activityByUser[e.user_id]) activityByUser[e.user_id] = [];
    activityByUser[e.user_id].push(e.created_at);
  });

  var contribCount = {};
  var lanternSum = {};
  toolkitRows.forEach(function (t) {
    lanternSum[t.author_id] = (lanternSum[t.author_id] || 0) + (t.lanterns || 0);
    (t.contributors || []).forEach(function () {
      /* counted below from join rows */
    });
  });
  toolkitRows.forEach(function (t) {
    (t.contributors || []).forEach(function (row) {
      var slug = row.profile && row.profile.slug;
      if (!slug) return;
      contribCount[slug] = (contribCount[slug] || 0) + 1;
    });
  });
  discussionRows.forEach(function (d) {
    lanternSum[d.author_id] = (lanternSum[d.author_id] || 0) + (d.lanterns || 0);
  });

  var contributors = profileRows.map(function (p) {
    return mapProfile(p, {
      lanterns: lanternSum[p.id] || 0,
      contributions: contribCount[p.slug] || 0,
      activity: activityByUser[p.id] || []
    });
  });

  var repliesByToolkit = {};
  var repliesByDiscussion = {};
  replyRows.forEach(function (r) {
    var item = { who: r.author && r.author.slug, when: isoStamp(r.created_at), text: r.body, id: r.id };
    if (r.toolkit_id) {
      if (!repliesByToolkit[r.toolkit_id]) repliesByToolkit[r.toolkit_id] = [];
      repliesByToolkit[r.toolkit_id].push(item);
    }
    if (r.discussion_id) {
      if (!repliesByDiscussion[r.discussion_id]) repliesByDiscussion[r.discussion_id] = [];
      repliesByDiscussion[r.discussion_id].push(item);
    }
  });

  var publicToolkits = [];
  var mine = [];
  for (var ti = 0; ti < toolkitRows.length; ti++) {
    var row = toolkitRows[ti];
    row.thread = repliesByToolkit[row.id] || [];
    var mapped = mapToolkit(row);
    if (row.status === "approved") publicToolkits.push(mapped);
    if (uid && row.author_id === uid) mine.push(mapped);
  }

  var insights = insightRows.map(function (i) {
    return {
      id: i.slug,
      uuid: i.id,
      title: i.title,
      author: i.author && i.author.slug,
      date: isoDay(i.published_at),
      read: i.read_label,
      tag: i.tag,
      excerpt: i.excerpt,
      body: i.body || [],
      checklist: i.checklist || [],
      example: !!i.is_example
    };
  });

  var publications = [];
  for (var pi = 0; pi < pubRows.length; pi++) {
    var p = pubRows[pi];
    var fileUrl = null;
    if (p.storage_path) {
      var signed = await sb.storage.from("toolkit-files").createSignedUrl(p.storage_path, 3600);
      if (signed.data) fileUrl = signed.data.signedUrl;
    }
    publications.push({
      id: p.slug,
      uuid: p.id,
      type: p.pub_type,
      title: p.title,
      author: p.author && p.author.slug,
      year: String(p.year),
      pages: p.pages,
      summary: p.summary,
      fileUrl: fileUrl,
      example: !!p.is_example
    });
  }

  var discussions = discussionRows.map(function (d) {
    return {
      id: d.slug,
      uuid: d.id,
      title: d.title,
      author: d.author && d.author.slug,
      channel: d.channel,
      replies: d.replies,
      lanterns: d.lanterns,
      last: isoStamp(d.last_reply_at),
      thread: repliesByDiscussion[d.id] || [],
      toolkitId: d.toolkit_id,
      example: !!d.is_example
    };
  });

  var me = null;
  if (uid) {
    var mineProfile = contributors.filter(function (c) { return c.uuid === uid; })[0];
    if (mineProfile) me = mineProfile;
  }

  var queue = [];
  var reports = [];
  if (me && me.appRole === "admin") {
    var pending = await sb.from("toolkits").select("id, slug, title, practice, author_id, status, author:profiles!author_id (slug, name)").eq("status", "pending");
    if (pending.error) throw pending.error;
    queue = (pending.data || []).map(function (t) {
      return { id: t.slug, uuid: t.id, title: t.title, practice: t.practice, authorName: t.author && t.author.name, status: t.status };
    });
    var reps = await sb.from("reports").select("id, target_type, target_id, reason, status, created_at").eq("status", "open").order("created_at", { ascending: false });
    if (reps.error) throw reps.error;
    reports = reps.data || [];
  }

  var fallback = window.ND || {};
  return {
    site: { name: "Night Desk", domain: "darknight.online", example: publicToolkits.some(function (t) { return t.example; }) },
    practices: practices.length ? practices : fallback.practices,
    formats: formats.length ? formats : fallback.formats,
    sectors: sectors.length ? sectors : fallback.sectors,
    contributors: contributors,
    toolkits: publicToolkits,
    mine: mine,
    insights: insights,
    publications: publications,
    discussions: discussions,
    discussionsOnToolkit: (publicToolkits.filter(function (t) { return t.id === "steerco-pack"; })[0] || {}).thread || [],
    live: true,
    me: me,
    session: session,
    queue: queue,
    reports: reports
  };
}
