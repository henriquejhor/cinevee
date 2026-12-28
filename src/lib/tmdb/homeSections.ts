/**
 * Seções editoriais da Home agregadas com cache in-memory no servidor.
 *
 * - TTL: 30 minutos. Dentro do TTL, reutiliza sem chamar o TMDB.
 * - Fora do TTL (ou sem cache), busca todas as seções em paralelo.
 * - REGRA: se QUALQUER seção cair no fallback mockado (`usedFallback`),
 *   o resultado NUNCA sobrescreve o cache — evita
 *   congelar dados fictícios até o próximo TTL. Com cache anterior
 *   válido (mesmo expirado), devolve-o; sem cache, devolve o fallback
 *   apenas para a resposta atual, sem persistir.
 */
import type { ContentItem } from "../../types/content";
import { streamingFresh } from "../../data/mockContent";
import { getPopularMovies, getPopularTv } from "./popular";
import { getStreamingContent } from "./streaming";
import { getTopRatedContent } from "./topRated";
import { getTrendingWeek } from "./trending";

const HOME_SECTIONS_TTL_MS = 30 * 60 * 1000;

export interface HomeSections {
  trending: ContentItem[];
  streaming: ContentItem[];
  topRated: ContentItem[];
  popularMovies: ContentItem[];
  popularTv: ContentItem[];
}

interface HomeSectionsCache {
  sections: HomeSections;
  cachedAt: number;
}

let cache: HomeSectionsCache | null = null;

export async function getHomeSections(): Promise<HomeSections> {
  const now = Date.now();
  if (cache && now - cache.cachedAt < HOME_SECTIONS_TTL_MS) {
    return cache.sections;
  }

  const [trending, topRated, popularMovies, popularTv] = await Promise.all([
    getTrendingWeek(),
    getTopRatedContent(),
    getPopularMovies(),
    getPopularTv(),
  ]);

  let streaming: ContentItem[];
  let streamingFailed = false;
  try {
    streaming = await getStreamingContent("all");
  } catch {
    streamingFailed = true;
    streaming = streamingFresh;
  }

  const fallbackSections: string[] = [];
  if (trending.usedFallback) fallbackSections.push("em-alta");
  if (topRated.usedFallback) fallbackSections.push("muito-bem-avaliados");
  if (popularMovies.usedFallback) fallbackSections.push("filmes-populares");
  if (popularTv.usedFallback) fallbackSections.push("series-populares");
  if (streamingFailed) fallbackSections.push("nos-streamings");

  const sections: HomeSections = {
    trending: trending.items,
    streaming,
    topRated: topRated.items,
    popularMovies: popularMovies.items,
    popularTv: popularTv.items,
  };

  if (fallbackSections.length > 0) {
    console.warn(
      `[HOME][fallback] secoes=${fallbackSections.join(",")} cache_anterior=${cache ? "sim" : "nao"} — resultado nao gravado em cache.`,
    );
    return cache ? cache.sections : sections;
  }

  cache = { sections, cachedAt: now };
  return sections;
}
