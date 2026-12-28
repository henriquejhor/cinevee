/**
 * Tilt sutil + brilho especular para `.cinevee-card` (desktop apenas).
 *
 * - Delegação global registrada UMA única vez (sobrevive ao `<ClientRouter />`).
 * - Limpa referência ao card ativo em `astro:before-swap` e em `cinevee:motion-change`.
 * - Escreve `transform` diretamente no card e no sheen (sem CSS var no pai).
 */
import { isMotionReduced, onMotionChange } from "./preferences";

const MAX_TILT_DEG = 4.6;
const LIFT_PX = 4;

let initialized = false;

export function initCardTilt(): void {
  if (initialized) return;
  initialized = true;

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!finePointer.matches) return;

  let activeCard: HTMLElement | null = null;
  let activeSheen: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;
  let rafId = 0;

  function resetCard(card: HTMLElement | null, sheen: HTMLElement | null): void {
    if (card) {
      delete card.dataset.tilting;
      card.style.transform = "";
    }
    if (sheen) {
      sheen.style.opacity = "";
      sheen.style.transform = "";
    }
  }

  function clearActive(): void {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    resetCard(activeCard, activeSheen);
    activeCard = null;
    activeSheen = null;
  }

  function applyFrame(): void {
    rafId = 0;
    if (!activeCard || !activeCard.isConnected || document.visibilityState === "hidden" || isMotionReduced()) {
      clearActive();
      return;
    }
    const rect = activeCard.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const nx = Math.max(-1, Math.min(1, ((pendingX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((pendingY - rect.top) / rect.height) * 2 - 1));
    const rotY = nx * MAX_TILT_DEG;
    const rotX = -ny * MAX_TILT_DEG;

    activeCard.dataset.tilting = "true";
    activeCard.style.transform = `perspective(820px) translate3d(0, -${LIFT_PX}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;

    if (activeSheen) {
      const sx = nx * 24;
      const sy = ny * 24;
      activeSheen.style.opacity = "1";
      activeSheen.style.transform = `translate3d(${sx.toFixed(1)}%, ${sy.toFixed(1)}%, 0)`;
    }
  }

  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || !finePointer.matches || isMotionReduced()) {
        if (activeCard) clearActive();
        return;
      }

      const target = event.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>(".cinevee-card") ?? null;

      if (card !== activeCard) {
        resetCard(activeCard, activeSheen);
        activeCard = card;
        activeSheen = card?.querySelector<HTMLElement>(".cinevee-poster-sheen") ?? null;
      }
      if (!activeCard) return;

      pendingX = event.clientX;
      pendingY = event.clientY;
      if (!rafId) rafId = requestAnimationFrame(applyFrame);
    },
    { passive: true },
  );

  document.addEventListener("pointerleave", clearActive);
  document.addEventListener("astro:before-swap", clearActive);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") clearActive();
  });
  onMotionChange((reduced) => {
    if (reduced) clearActive();
  });
}
