/**
 * GET /api/onboarding/candidates
 *
 * Fornece lotes enxutos de filmes e séries reais do TMDB para o Passo 2
 * da calibração de gosto (grid vivo com flip e fila de reposição).
 *
 * Query params:
 * - genres: chaves semânticas separadas por vírgula (ex.: "thriller,science_fiction", até 5)
 * - mediaType: "all" | "movie" | "tv" (default "all")
 * - page: inteiro 1..20 (default 1)
 * - exclude: pares "movie:123,tv:456" já exibidos nesta sessão
 *
 * Quando há sessão autenticada, exclui também títulos que já estão em
 * Assistidos ou na Minha Lista no Supabase (sempre em try/catch).
 */
import type { APIRoute } from "astro";
import { genreIdsFor } from "../../../lib/discovery/genres";
import { tmdbFetch } from "../../../lib/tmdb/client";
import { buildPosterUrl } from "../../../lib/tmdb/image";
import type { TmdbListResponse, TmdbMovie, TmdbTv } from "../../../lib/tmdb/types";
import { getCurrentUser } from "../../../lib/supabase/server";
import { getUserWatchedTitles } from "../../../lib/watched/service";
import { getUserWatchlist } from "../../../lib/watchlist/service";
import { GENRE_OPTIONS, type GenreKey } from "../../../types/discovery";

export const prerender = false;

type FilterType = "all" | "movie" | "tv";

export interface OnboardingCandidate {
  tmdbId: number;
  mediaType: "movie" | "tv";
  title: string;
  year: number | null;
  posterUrl: string;
}

const ALLOWED_GENRES = new Set<string>(GENRE_OPTIONS.map((g) => g.value));
const MAX_GENRES = 5;
const MAX_EXCLUDE = 500;
const MAX_PAGE = 20;
const TARGET_BATCH = 36;

function parseGenres(raw: string | null): GenreKey[] {
  if (!raw) return [];
  const out: GenreKey[] = [];
  for (const part of raw.split(",")) {
    const key = part.trim();
    if (ALLOWED_GENRES.has(key) && !out.includes(key as GenreKey)) {
      out.push(key as GenreKey);
      if (out.length >= MAX_GENRES) break;
    }
  }
  return out;
}

function parseMediaType(raw: string | null): FilterType {
  if (raw === "movie" || raw === "tv") return raw;
  return "all";
}

function parsePage(raw: string | null): number {
  const n = Number.parseInt(raw ?? "1", 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_PAGE);
}

function parseExclude(raw: string | null): Set<string> {
  const set = new Set<string>();
  if (!raw) return set;
  for (const part of raw.split(",")) {
    const key = part.trim();
    if (/^(movie|tv):\d+$/.test(key)) {
      set.add(key);
      if (set.size >= MAX_EXCLUDE) break;
    }
  }
  return set;
}

function extractYear(date?: string): number | null {
  if (!date || date.length < 4) return null;
  const year = Number.parseInt(date.slice(0, 4), 10);
  return Number.isNaN(year) ? null : year;
}

function normalizeMovie(movie: TmdbMovie): OnboardingCandidate | null {
  if (!movie || typeof movie.id !== "number" || movie.id <= 0) return null;
  const title = movie.title?.trim();
  const posterUrl = buildPosterUrl(movie.poster_path, "w342");
  if (!title || !posterUrl) return null;
  return {
    tmdbId: movie.id,
    mediaType: "movie",
    title,
    year: extractYear(movie.release_date),
    posterUrl,
  };
}

function normalizeTv(tv: TmdbTv): OnboardingCandidate | null {
  if (!tv || typeof tv.id !== "number" || tv.id <= 0) return null;
  const title = tv.name?.trim();
  const posterUrl = buildPosterUrl(tv.poster_path, "w342");
  if (!title || !posterUrl) return null;
  return {
    tmdbId: tv.id,
    mediaType: "tv",
    title,
    year: extractYear(tv.first_air_date),
    posterUrl,
  };
}

async function fetchMoviePage(
  genres: GenreKey[],
  page: number,
  relaxed = false,
): Promise<{ items: OnboardingCandidate[]; hasMore: boolean }> {
  const params: Record<string, string | number | boolean> = {
    language: "pt-BR",
    sort_by: "vote_count.desc",
    include_adult: false,
    page,
  };
  if (!relaxed) {
    params["vote_count.gte"] = 500;
    params["vote_average.gte"] = 6.2;
    const ids = genreIdsFor(genres, "movie");
    if (ids.length > 0) params.with_genres = ids.join("|");
  } else {
    params["vote_count.gte"] = 200;
  }

  const data = await tmdbFetch<TmdbListResponse<TmdbMovie>>("/discover/movie", {
    params,
  });
  const items = (data.results ?? [])
    .map(normalizeMovie)
    .filter((item): item is OnboardingCandidate => item !== null);
  return {
    items,
    hasMore: data.page < Math.min(data.total_pages, MAX_PAGE),
  };
}

async function fetchTvPage(
  genres: GenreKey[],
  page: number,
  relaxed = false,
): Promise<{ items: OnboardingCandidate[]; hasMore: boolean }> {
  const params: Record<string, string | number | boolean> = {
    language: "pt-BR",
    sort_by: "vote_count.desc",
    include_adult: false,
    page,
  };
  if (!relaxed) {
    params["vote_count.gte"] = 300;
    params["vote_average.gte"] = 6.2;
    const ids = genreIdsFor(genres, "tv");
    if (ids.length > 0) params.with_genres = ids.join("|");
  } else {
    params["vote_count.gte"] = 100;
  }

  const data = await tmdbFetch<TmdbListResponse<TmdbTv>>("/discover/tv", {
    params,
  });
  const items = (data.results ?? [])
    .map(normalizeTv)
    .filter((item): item is OnboardingCandidate => item !== null);
  return {
    items,
    hasMore: data.page < Math.min(data.total_pages, MAX_PAGE),
  };
}

function interleave(
  movies: OnboardingCandidate[],
  shows: OnboardingCandidate[],
): OnboardingCandidate[] {
  const out: OnboardingCandidate[] = [];
  const max = Math.max(movies.length, shows.length);
  for (let i = 0; i < max; i++) {
    if (i < movies.length) out.push(movies[i]);
    if (i < shows.length) out.push(shows[i]);
  }
  return out;
}

export const GET: APIRoute = async ({ request, cookies, url }) => {
  const genres = parseGenres(url.searchParams.get("genres"));
  const mediaType = parseMediaType(url.searchParams.get("mediaType"));
  const page = parsePage(url.searchParams.get("page"));
  const excluded = parseExclude(url.searchParams.get("exclude"));

  // Exclui Assistidos e Minha Lista da conta autenticada (nunca derruba a rota).
  try {
    const { supabase, user } = await getCurrentUser(request, cookies);
    if (user) {
      const [watchedRes, watchlistRes] = await Promise.allSettled([
        getUserWatchedTitles({ supabase, user }),
        getUserWatchlist({ supabase, user }),
      ]);
      if (watchedRes.status === "fulfilled") {
        for (const item of watchedRes.value) {
          excluded.add(`${item.mediaType}:${item.tmdbId}`);
        }
      }
      if (watchlistRes.status === "fulfilled") {
        for (const item of watchlistRes.value) {
          excluded.add(`${item.mediaType}:${item.tmdbId}`);
        }
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.warn(`[Onboarding] Falha ao ler assistidos/lista (${message}).`);
  }

  try {
    const wantsMovies = mediaType === "all" || mediaType === "movie";
    const wantsTv = mediaType === "all" || mediaType === "tv";

    const [movieRes, tvRes] = await Promise.all([
      wantsMovies
        ? fetchMoviePage(genres, page, false).catch(() => ({
            items: [] as OnboardingCandidate[],
            hasMore: false,
          }))
        : Promise.resolve({ items: [] as OnboardingCandidate[], hasMore: false }),
      wantsTv
        ? fetchTvPage(genres, page, false).catch(() => ({
            items: [] as OnboardingCandidate[],
            hasMore: false,
          }))
        : Promise.resolve({ items: [] as OnboardingCandidate[], hasMore: false }),
    ]);

    let combined =
      mediaType === "all"
        ? interleave(movieRes.items, tvRes.items)
        : mediaType === "movie"
          ? movieRes.items
          : tvRes.items;
    let hasMore = (movieRes.hasMore || tvRes.hasMore) && page < MAX_PAGE;

    const filterFresh = (list: OnboardingCandidate[]): OnboardingCandidate[] => {
      const seen = new Set<string>();
      const out: OnboardingCandidate[] = [];
      for (const item of list) {
        const key = `${item.mediaType}:${item.tmdbId}`;
        if (excluded.has(key) || seen.has(key)) continue;
        seen.add(key);
        out.push(item);
        if (out.length >= TARGET_BATCH) break;
      }
      return out;
    };

    let items = filterFresh(combined);

    // Fallback amplo caso o recorte de gêneros esgote cedo ou esteja vazio.
    if (items.length < 16 && (genres.length > 0 || page > 1)) {
      const [fallbackMovie, fallbackTv] = await Promise.all([
        wantsMovies
          ? fetchMoviePage([], page, true).catch(() => ({
              items: [] as OnboardingCandidate[],
              hasMore: false,
            }))
          : Promise.resolve({ items: [] as OnboardingCandidate[], hasMore: false }),
        wantsTv
          ? fetchTvPage([], page, true).catch(() => ({
              items: [] as OnboardingCandidate[],
              hasMore: false,
            }))
          : Promise.resolve({ items: [] as OnboardingCandidate[], hasMore: false }),
      ]);
      combined = [
        ...items,
        ...(mediaType === "all"
          ? interleave(fallbackMovie.items, fallbackTv.items)
          : mediaType === "movie"
            ? fallbackMovie.items
            : fallbackTv.items),
      ];
      items = filterFresh(combined);
      hasMore = hasMore || ((fallbackMovie.hasMore || fallbackTv.hasMore) && page < MAX_PAGE);
    }

    return new Response(JSON.stringify({ items, page, hasMore }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.error(`[Onboarding] Falha ao buscar candidatos TMDB (${message}).`);
    return new Response(
      JSON.stringify({ error: "Não foi possível carregar títulos agora." }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
};
