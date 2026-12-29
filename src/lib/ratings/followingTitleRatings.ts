/**
 * Avaliações de quem o usuário logado segue para um título específico.
 *
 * Regras de segurança e privacidade (sem migrations / sem alterações de RLS):
 * - SOMENTE server-side (frontmatter). Nunca importar no browser.
 * - Reutiliza a RPC existente `get_following_feed(p_limit, p_offset)` que já
 *   aplica no SQL:
 *   - apenas usuários seguidos por `auth.uid()`;
 *   - exclusão bidirecional de `user_blocks`;
 *   - flags `profile_public`, `show_activity`, `show_ratings` e `show_reviews`.
 * - Qualquer falha ou ausência de sessão degrada para lista vazia (nunca 500).
 * - Varre até 6 páginas (até 144 eventos recentes; para contas menores para
 *   logo na primeira página com < 24 itens).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ContentType } from "../../types/content";

export interface FollowingTitleRating {
  displayName: string | null;
  username: string;
  avatarUrl: string | null;
  rating: number;
  reviewText: string | null;
  activityAt: string;
}

interface FeedRow {
  event_type: unknown;
  actor_display_name: unknown;
  actor_username: unknown;
  actor_avatar_path: unknown;
  tmdb_id: unknown;
  media_type: unknown;
  rating: unknown;
  review_text: unknown;
  activity_at: unknown;
}

const AVATAR_BUCKET = "avatars";
const PAGE_SIZE = 24;
const MAX_PAGES = 6;

function avatarPublicUrl(
  supabase: SupabaseClient,
  avatarPath: string | null,
): string | null {
  if (!avatarPath) return null;
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(avatarPath);
  return data?.publicUrl ?? null;
}

export async function getFollowingRatingsForTitle(
  supabase: SupabaseClient,
  target: { tmdbId: number; mediaType: ContentType },
): Promise<FollowingTitleRating[]> {
  try {
    const out: FollowingTitleRating[] = [];
    const seen = new Set<string>();

    for (let page = 0; page < MAX_PAGES; page++) {
      const { data, error } = await supabase.rpc("get_following_feed", {
        p_limit: PAGE_SIZE,
        p_offset: page * PAGE_SIZE,
      });
      if (error || !Array.isArray(data) || data.length === 0) break;

      for (const raw of data as FeedRow[]) {
        if (!raw || typeof raw !== "object") continue;
        if (raw.event_type !== "rating") continue;
        if (raw.media_type !== target.mediaType) continue;
        if (Number(raw.tmdb_id) !== target.tmdbId) continue;

        const username =
          typeof raw.actor_username === "string" ? raw.actor_username.trim() : "";
        if (!username || seen.has(username)) continue;

        const rating = Number(raw.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) continue;

        const activityAt =
          typeof raw.activity_at === "string" && !Number.isNaN(Date.parse(raw.activity_at))
            ? raw.activity_at
            : null;
        if (!activityAt) continue;

        seen.add(username);
        out.push({
          displayName:
            typeof raw.actor_display_name === "string" && raw.actor_display_name.trim()
              ? raw.actor_display_name.trim()
              : null,
          username,
          avatarUrl: avatarPublicUrl(
            supabase,
            typeof raw.actor_avatar_path === "string" ? raw.actor_avatar_path : null,
          ),
          rating,
          reviewText:
            typeof raw.review_text === "string" && raw.review_text.trim()
              ? raw.review_text.trim()
              : null,
          activityAt,
        });
      }

      if (data.length < PAGE_SIZE) break;
    }

    return out;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.warn(`[Details] Falha ao carregar avaliações de seguidos (${message}).`);
    return [];
  }
}
