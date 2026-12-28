/**
 * Helper mínimo de ciclo de vida para `<ClientRouter />`.
 *
 * - Registra callbacks de limpeza executados em `astro:before-swap`.
 * - Evita listeners duplicados, loops `rAF` órfãos e `IntersectionObserver`s
 *   vazando quando o usuário navega entre `/`, `/catalogo`, `/buscar` e `/titulo/*`.
 */
const cleanups = new Set<() => void>();
let bound = false;

export function onPageCleanup(fn: () => void): () => void {
  if (!bound) {
    bound = true;
    document.addEventListener("astro:before-swap", () => {
      for (const cleanup of [...cleanups]) {
        try {
          cleanup();
        } catch {
          // Isola falhas individuais na desmontagem da página.
        }
      }
      cleanups.clear();
    });
  }
  cleanups.add(fn);
  return () => {
    cleanups.delete(fn);
  };
}
