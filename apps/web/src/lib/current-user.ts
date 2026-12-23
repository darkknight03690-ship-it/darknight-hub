import { hasPublicEnv } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  slug: string;
  name: string;
  initials: string;
  bio: string;
  firm: string;
  role_title: string;
  headline: string;
  location: string;
  website_url: string;
  linkedin_url: string;
  skills: string[];
  practices: string[];
  industries: string[];
  languages: string[];
  app_role: string;
  account_kind: string;
  onboarding_completed: boolean;
  avatar_path: string | null;
  cover_path: string | null;
  follower_count: number;
  following_count: number;
  post_count: number;
};

export async function getCurrentProfile(): Promise<Profile | null> {
  if (!hasPublicEnv()) return null;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (data as Profile | null) ?? null;
}
