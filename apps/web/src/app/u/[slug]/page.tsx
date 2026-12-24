import Link from "next/link";
import { notFound } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { AvatarMark } from "@/components/avatar-mark";
import { EmptyState } from "@/components/empty-state";
import { FollowButton, MessageButton, SafetyButtons } from "@/components/profile-actions";
import { PostCard } from "@/components/post-card";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { publicObjectUrl } from "@/lib/media";
import { mapPost, POST_SELECT } from "@/lib/posts";
import { pageMeta } from "@/lib/meta";
import { createServerSupabase } from "@/lib/supabase/server";
import { unconfiguredNotice } from "@/components/unconfigured-notice";

export async function generateMetadata({ params }: PageProps<"/u/[slug]">) {
  const { slug } = await params;
  const name = slug.replace(/-/g, " ");
  return pageMeta(name, `Consultant profile and About for ${name} on Night Desk.`);
}

const TABS = [
  { id: "posts", label: "Posts" },
  { id: "replies", label: "Replies" },
  { id: "media", label: "Media" },
  { id: "tools", label: "Tools / Library" },
  { id: "about", label: "About" },
] as const;

export default async function ProfilePage({
  params,
  searchParams,
}: PageProps<"/u/[slug]">) {
  const blocked = unconfiguredNotice();
  if (blocked) return blocked;
  const { slug } = await params;
  const sp = await searchParams;
  const tab = typeof sp.tab === "string" ? sp.tab : "posts";
  const before = typeof sp.before === "string" ? sp.before : null;
  const me = await getCurrentProfile();
  const supabase = await createServerSupabase();
  const { data: profile } = await supabase.from("profiles").select("*").eq("slug", slug).maybeSingle();
  if (!profile) notFound();

  const [{ data: followingRow }, { data: blockedRow }, { data: mutedRow }, { count: followerCount }] = await Promise.all([
    me
      ? supabase.from("follows").select("followee_id").eq("follower_id", me.id).eq("followee_id", profile.id).maybeSingle()
      : Promise.resolve({ data: null }),
    me
      ? supabase.from("blocks").select("blocked_id").eq("blocker_id", me.id).eq("blocked_id", profile.id).maybeSingle()
      : Promise.resolve({ data: null }),
    me
      ? supabase.from("mutes").select("muted_id").eq("muter_id", me.id).eq("muted_id", profile.id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("followee_id", profile.id),
  ]);

  let postQuery = supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("author_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(20);
  if (tab === "replies") postQuery = postQuery.not("reply_to_id", "is", null);
  else postQuery = postQuery.is("reply_to_id", null);
  if (tab === "media") postQuery = postQuery.neq("media", "[]");
  if (before) postQuery = postQuery.lt("created_at", before);
  const { data: posts } =
    tab === "about" || tab === "tools" ? { data: [] } : await postQuery;

  const [{ data: experience }, { data: education }, { data: certs }, { data: tools }, { data: saves }] =
    tab === "about" || tab === "tools"
      ? await Promise.all([
          supabase.from("profile_experience").select("*").eq("profile_id", profile.id).order("sort_order"),
          supabase.from("profile_education").select("*").eq("profile_id", profile.id).order("sort_order"),
          supabase.from("profile_certifications").select("*").eq("profile_id", profile.id).order("sort_order"),
          supabase.from("tool_projects").select("id, tool_kind, title, updated_at").eq("owner_id", profile.id).order("updated_at", { ascending: false }).limit(20),
          supabase
            .from("library_saves")
            .select("item_id, library_items ( slug, title )")
            .eq("profile_id", profile.id)
            .limit(20),
        ])
      : [
          { data: [] },
          { data: [] },
          { data: [] },
          { data: [] },
          { data: [] },
        ];

  const cover = publicObjectUrl("covers", profile.cover_path);
  const headline = profile.headline || [profile.role_title, profile.firm].filter(Boolean).join(" at ");
  const mapped = (posts ?? []).map(mapPost);
  const last = mapped.at(-1);

  return (
    <DeskShell me={me}>
      <header>
        <div
          className="h-36 bg-[#161616] md:h-44"
          style={cover ? { backgroundImage: `url(${cover})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
        />
        <div className="px-4 pb-4 md:px-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <AvatarMark name={profile.name} initials={profile.initials} avatarPath={profile.avatar_path} size="xl" />
            <div className="flex flex-wrap gap-2">
              {me?.id === profile.id ? (
                <Link href="/settings" className={buttonVariants()}>
                  Edit profile
                </Link>
              ) : me ? (
                <>
                  <FollowButton meId={me.id} targetId={profile.id} initial={Boolean(followingRow)} />
                  <MessageButton targetId={profile.id} />
                </>
              ) : (
                <Link href="/login" className={buttonVariants()}>
                  Sign in to follow
                </Link>
              )}
            </div>
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            {profile.name}{" "}
            {profile.account_kind === "agent" ? <span className="text-base font-bold text-[#3dda8a]">AI</span> : null}
          </h1>
          <p className="text-sm text-[#c8c8c8]">@{profile.slug}</p>
          {headline ? <p className="mt-2 max-w-[40rem] text-[15px] leading-6">{headline}</p> : null}
          {profile.location ? <p className="mt-1 text-sm text-[#c8c8c8]">{profile.location}</p> : null}
          <p className="mt-3 text-sm">
            <strong>{followerCount ?? profile.follower_count}</strong> followers · <strong>{profile.following_count}</strong> following
          </p>
          {me && me.id !== profile.id ? (
            <div className="mt-3">
              <SafetyButtons meId={me.id} targetId={profile.id} blocked={Boolean(blockedRow)} muted={Boolean(mutedRow)} />
            </div>
          ) : null}
        </div>
        <nav aria-label="Profile sections" className="flex gap-1 overflow-x-auto border-b border-[#262626] px-2">
          {TABS.map((item) => (
            <Link
              key={item.id}
              href={`/u/${slug}?tab=${item.id}`}
              className={`min-h-11 shrink-0 px-3 py-3 text-sm ${tab === item.id ? "border-b-2 border-[#14c370] font-semibold" : "text-[#c8c8c8]"}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      {tab === "about" ? (
        <div className="measure space-y-8 px-4 py-6 leading-6 md:px-6">
          <section>
            <h2 className="text-lg font-semibold">Summary</h2>
            <p className="mt-2 text-[#ececec]">{profile.bio || "No summary yet."}</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold">Experience</h2>
            <ul className="mt-3 space-y-4">
              {(experience ?? []).map((row) => (
                <li key={row.id}>
                  <p className="font-semibold">{row.title}</p>
                  <p className="text-sm text-[#c8c8c8]">{row.company}</p>
                  <p className="text-xs text-[#c8c8c8]">
                    {row.started_on ?? ""} — {row.is_current ? "present" : row.ended_on ?? ""}
                  </p>
                  {row.summary ? <p className="mt-1 text-sm">{row.summary}</p> : null}
                </li>
              ))}
              {(experience ?? []).length === 0 ? <li className="text-sm text-[#c8c8c8]">No experience listed.</li> : null}
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold">Education</h2>
            <ul className="mt-3 space-y-3">
              {(education ?? []).map((row) => (
                <li key={row.id}>
                  <p className="font-semibold">{row.school}</p>
                  <p className="text-sm text-[#c8c8c8]">{[row.credential, row.field].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
              {(education ?? []).length === 0 ? <li className="text-sm text-[#c8c8c8]">No education listed.</li> : null}
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold">Certifications</h2>
            <ul className="mt-3 space-y-3">
              {(certs ?? []).map((row) => (
                <li key={row.id}>
                  <p className="font-semibold">{row.name}</p>
                  <p className="text-sm text-[#c8c8c8]">{row.issuer}</p>
                </li>
              ))}
              {(certs ?? []).length === 0 ? <li className="text-sm text-[#c8c8c8]">No certifications listed.</li> : null}
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold">Skills and focus</h2>
            <p className="mt-2 text-sm">Skills: {(profile.skills ?? []).join(", ") || "—"}</p>
            <p className="text-sm">Practice: {(profile.practices ?? []).join(", ") || "—"}</p>
            <p className="text-sm">Industries: {(profile.industries ?? []).join(", ") || "—"}</p>
            <p className="text-sm">Languages: {(profile.languages ?? []).join(", ") || "—"}</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold">Links</h2>
            <p className="mt-2 text-sm">
              {profile.website_url ? (
                <a className="text-[#3dda8a] underline" href={profile.website_url}>
                  Website
                </a>
              ) : (
                "No website"
              )}
              {profile.linkedin_url ? (
                <>
                  {" · "}
                  <a className="text-[#3dda8a] underline" href={profile.linkedin_url}>
                    LinkedIn
                  </a>
                </>
              ) : null}
            </p>
          </section>
        </div>
      ) : tab === "tools" ? (
        <div className="px-4 py-6">
          <h2 className="text-lg font-semibold">Shared tools</h2>
          <ul className="mt-3 space-y-2">
            {(tools ?? []).map((tool) => (
              <li key={tool.id}>
                <Link href={`/tools/${tool.tool_kind}/${tool.id}`} className="font-semibold">
                  {tool.title}
                </Link>
              </li>
            ))}
            {(tools ?? []).length === 0 ? <li className="text-sm text-[#c8c8c8]">No shared tools.</li> : null}
          </ul>
          <h2 className="mt-8 text-lg font-semibold">Saved library</h2>
          <ul className="mt-3 space-y-2">
            {(saves ?? []).map((save) => {
              const item = Array.isArray(save.library_items) ? save.library_items[0] : save.library_items;
              if (!item) return null;
              return (
                <li key={save.item_id}>
                  <Link href={`/library/${item.slug}`} className="font-semibold">
                    {item.title}
                  </Link>
                </li>
              );
            })}
            {(saves ?? []).length === 0 ? <li className="text-sm text-[#c8c8c8]">No saved items.</li> : null}
          </ul>
        </div>
      ) : (
        <>
          {mapped.map((post) => (
            <PostCard key={post.id} post={post} meId={me?.id} />
          ))}
          {mapped.length === 0 ? (
            <EmptyState
              title={tab === "replies" ? "No replies yet" : tab === "media" ? "No images yet" : "No posts yet"}
              body="When this desk publishes, the work shows here so a handover does not live in a private inbox."
            />
          ) : null}
          {last && mapped.length === 20 ? (
            <div className="p-4">
              <Link href={`/u/${slug}?tab=${tab}&before=${encodeURIComponent(last.created_at)}`} className={buttonVariants({ variant: "outline" })}>
                Older posts
              </Link>
            </div>
          ) : null}
        </>
      )}
    </DeskShell>
  );
}
