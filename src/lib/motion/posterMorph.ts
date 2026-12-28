/**
 * Morphing compartilhado (shared-element View Transition) para pôsteres.
 *
 * Problema que resolve: o mesmo título pode aparecer em mais de um carrossel
 * (ex.: "Em alta" e "Filmes populares"). Colocar `transition:name` estático
 * em todos os cards duplicaria o nome e cancelaria a View Transition inteira.
 *
 * Solução: no clique (fase de captura) em qualquer link `/titulo/{type}/{id}`,
 * limpamos nomes antigos e aplicamos `view-transition-name: poster-{type}-{id}`
 * apenas no pôster clicado. Na página de destino (`/titulo/*`), o pôster hero
 * já possui o mesmo `transition:name` estático e único.
 */
import { isMotionReduced } from "./preferences";

let activePosterEl: HTMLElement | null = null;
let initialized = false;

function clearActive(): void {
  if (activePosterEl) {
    activePosterEl.style.viewTransitionName = "";
    activePosterEl = null;
  }
}

export function initPosterMorph(): void {
  if (initialized) return;
  initialized = true;

  document.addEventListener(
    "click",
    (event) => {
      if (isMotionReduced()) {
        clearActive();
        return;
      }
      const target = event.target as HTMLElement | null;
      const link = target?.closest<HTMLAnchorElement>('a[href^="/titulo/"]');
      if (!link) return;

      const href = link.getAttribute("href") ?? "";
      const match = href.match(/^\/titulo\/(movie|tv)\/(\d+)/);
      if (!match) return;

      const poster = link.querySelector<HTMLElement>(".cinevee-poster");
      if (!poster) return;

      clearActive();
      const name = `poster-${match[1]}-${match[2]}`;
      // Garante unicidade caso algum outro nó possua o mesmo nome inline.
      document.querySelectorAll<HTMLElement>(`[style*="view-transition-name"]`).forEach((el) => {
        if (el !== poster && el.style.viewTransitionName === name) {
          el.style.viewTransitionName = "";
        }
      });
      poster.style.viewTransitionName = name;
      activePosterEl = poster;
    },
    true,
  );

  // Ao finalizar a navegação (ou voltar), remove o nome dinâmico residual.
  document.addEventListener("astro:page-load", () => {
    window.setTimeout(() => {
      clearActive();
    }, 50);
  });
}
