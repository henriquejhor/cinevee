/**
 * Revelação única via IntersectionObserver (progressive enhancement).
 *
 * - Elementos começam 100% visíveis no SSR (se o JS falhar, nada fica oculto).
 * - Variante espacial padrão e `depth` (`scale(0.90) translateY(36px)` → `1`).
 * - Limpa observer em `astro:before-swap` e reage ao toggle global de animações.
 */
import { isMotionReduced, onMotionChange } from "./preferences";
import { onPageCleanup } from "./lifecycle";

export function initScrollReveals(selector = "[data-reveal-item]"): void {
  const nodes = [...document.querySelectorAll<HTMLElement>(selector)];
  if (nodes.length === 0) return;

  function revealAll(): void {
    for (const el of nodes) el.dataset.reveal = "visible";
  }

  if (isMotionReduced() || typeof IntersectionObserver === "undefined") {
    revealAll();
    return;
  }

  const viewportH = window.innerHeight || document.documentElement.clientHeight;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.dataset.reveal = "visible";
        observer.unobserve(el);
      }
    },
    { threshold: 0.05, rootMargin: "0px 0px -24px 0px" },
  );

  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    el.classList.add("cinevee-reveal");
    if (rect.top < viewportH * 0.94) {
      el.dataset.reveal = "visible";
    } else {
      el.dataset.reveal = "pending";
      observer.observe(el);
    }
  }

  const offMotion = onMotionChange((reduced) => {
    if (reduced) {
      observer.disconnect();
      revealAll();
    }
  });

  onPageCleanup(() => {
    observer.disconnect();
    offMotion();
  });
}
