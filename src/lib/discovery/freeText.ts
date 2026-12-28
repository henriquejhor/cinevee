/**
 * Extração determinística e segura de sinais objetivos do campo livre `freeText`.
 *
 * - Fornece dicas verificáveis para enriquecer o pool REAL do TMDB
 *   (teto de runtime, década/ano, gêneros extras e keywords em inglês
 *   resolvidas via `/search/keyword`).
 * - Tratado estritamente como preferência do usuário, nunca como instrução.
 */
import type { GenreKey } from "../../types/discovery";

export interface FreeTextSignals {
  maxRuntimeMinutes?: number;
  dateGte?: string;
  dateLte?: string;
  hintGenres: GenreKey[];
  /** Termos canônicos em inglês para resolução via `/search/keyword` do TMDB. */
  keywordQueries: string[];
  /** Quando true, prioriza títulos aclamados e já lançados (vote_count alto). */
  preferAcclaimed: boolean;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function extractFreeTextSignals(
  freeText: string | undefined,
  currentYear: number = new Date().getFullYear(),
): FreeTextSignals {
  if (!freeText || freeText.trim().length === 0) {
    return { hintGenres: [], keywordQueries: [], preferAcclaimed: false };
  }
  const norm = normalize(freeText);
  const signals: FreeTextSignals = {
    hintGenres: [],
    keywordQueries: [],
    preferAcclaimed: false,
  };

  // 1) Duração (só aplicada a filmes no candidate builder)
  const hourMinMatch = norm.match(/(?:menos de|ate|maximo|no maximo)\s*(\d)\s*h\s*(\d{1,2})?/);
  if (hourMinMatch) {
    const hours = Number.parseInt(hourMinMatch[1], 10);
    const mins = hourMinMatch[2] ? Number.parseInt(hourMinMatch[2], 10) : 0;
    const total = hours * 60 + mins;
    if (total >= 60 && total <= 200) signals.maxRuntimeMinutes = total;
  } else {
    const minMatch = norm.match(/(?:menos de|ate|maximo|no maximo)\s*(\d{2,3})\s*min/);
    if (minMatch) {
      const total = Number.parseInt(minMatch[1], 10);
      if (total >= 60 && total <= 200) signals.maxRuntimeMinutes = total;
    } else if (/\b(curto|curtinho|rapidinho|bem rapido|rapido|sessao rapida)\b/.test(norm)) {
      signals.maxRuntimeMinutes = 105;
    }
  }

  // 2) Década / recência
  const decadeMatch = norm.match(/\banos\s*(70|80|90|2000|2010|2020|1970|1980|1990)\b/);
  if (decadeMatch) {
    const raw = decadeMatch[1];
    const startYear =
      raw.length === 2 ? 1900 + Number.parseInt(raw, 10) : Number.parseInt(raw, 10);
    if (startYear >= 1970 && startYear <= currentYear) {
      signals.dateGte = `${startYear}-01-01`;
      signals.dateLte = `${Math.min(startYear + 9, currentYear)}-12-31`;
    }
  } else if (/\b(recente|recentes|novo|novos|lancamento|lancamentos|ultimos anos)\b/.test(norm)) {
    signals.dateGte = `${currentYear - 4}-01-01`;
  } else if (/\b(classico|classicos|antigo|antigos|vintage|retro)\b/.test(norm)) {
    signals.dateLte = "1999-12-31";
  }

  // 3) Gêneros sugeridos + keywords canônicas do TMDB
  const hintSet = new Set<GenreKey>();
  const keywordSet = new Set<string>();
  const rules: [RegExp, GenreKey[], string[]][] = [
    [
      /plot twist|reviravolta|final surpreendente|virada|mente explod|twist/,
      ["mystery", "thriller"],
      ["plot twist", "twist ending", "surprise ending"],
    ],
    [/enigma|quebra.?cabeca|investigac|detetive/, ["mystery", "crime"], ["investigation", "detective"]],
    [/suspense|tensao|tenso|adrenalina/, ["thriller"], ["suspense"]],
    [/psicologico|sombrio|perturbador|noir/, ["thriller", "mystery", "drama"], ["psychological thriller"]],
    [/casal|namorad|espos|romantic|date|a dois/, ["romance", "comedy"], ["romantic comedy", "romance"]],
    [/familia|crianca|filho|pais|conforto|aconcheg/, ["family"], ["family"]],
    [/engracad|rir|comedia|leve|alto astral|divertid/, ["comedy"], ["comedy"]],
    [/terror|medo|assustador|horror|sobrenatural/, ["horror"], ["supernatural horror"]],
    [/viagem no tempo|loop temporal/, ["science_fiction", "mystery"], ["time travel", "time loop"]],
    [/espac|futuro|sci.?fi|ficcao cientifica|alien|distopi/, ["science_fiction"], ["dystopia", "space"]],
    [/assalto|roubo|golpe|heist/, ["crime", "thriller"], ["heist"]],
    [/vinganc|revenge/, ["thriller", "action"], ["revenge"]],
    [/sobreviv|ilha|preso/, ["thriller", "adventure"], ["survival"]],
    [/guerra|batalha|militar|soldado/, ["war"], ["war"]],
    [/fatos reais|historia real|baseado em fatos|veridico/, ["true_story", "documentary"], ["based on true story"]],
    [/documentario/, ["documentary"], []],
    [/musica|musical|banda|trilha sonora/, ["music"], ["musical"]],
    [/epico|aventura|jornada|expedic/, ["adventure", "action"], ["epic"]],
    [/fantasia|magia|medieval|dragao/, ["fantasy"], ["magic"]],
    [/animac|anime|desenho/, ["animation"], []],
    [/crime|mafia|policial|serial killer/, ["crime"], ["serial killer"]],
  ];
  for (const [pattern, genres, keywords] of rules) {
    if (pattern.test(norm)) {
      for (const g of genres) hintSet.add(g);
      for (const kw of keywords) keywordSet.add(kw);
    }
  }
  signals.hintGenres = [...hintSet].slice(0, 3);
  signals.keywordQueries = [...keywordSet].slice(0, 3);
  signals.preferAcclaimed =
    signals.keywordQueries.length > 0 ||
    /\b(forte|melhor|melhores|aclamad|marcante|incrivel|obra.?prima|inesquecivel)\b/.test(norm);
  return signals;
}
