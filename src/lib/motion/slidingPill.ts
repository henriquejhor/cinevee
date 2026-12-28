/**
 * Indicador deslizante (`pill`) para barras de chips/filtros e tabs.
 * Limpa ResizeObserver/resize em `astro:before-swap`.
 */
import { isMotionReduced } from "./preferences";
import { onPageCleanup } from "./lifecycle";

export interface SlidingPillController {
  update: (activeButton: HTMLButtonElement | null, instant?: boolean) => void;
  measure: () => void;
}

export function initSlidingPill(
  track: HTMLElement,
  radius = "9999px",
): SlidingPillController | null {
  const buttons = [...track.querySelectorAll<HTMLButtonElement>("button")];
  const mirror = track.querySelector<HTMLElement>("[data-pill-mirror]");
  if (buttons.length === 0 || !mirror) return null;

  let current: HTMLButtonElement | null =
    buttons.find(
      (btn) =>
        btn.getAttribute("aria-pressed") === "true" ||
        btn.getAttribute("aria-selected") === "true",
    ) ??
    buttons[0] ??
    null;

  function applyClip(btn: HTMLButtonElement, instant: boolean): void {
    const trackWidth = track.scrollWidth;
    if (trackWidth <= 0) return;

    const left = btn.offsetLeft;
    const right = Math.max(0, trackWidth - (left + btn.offsetWidth));

    if (instant || isMotionReduced()) {
      const prev = mirror!.style.transition;
      mirror!.style.transition = "none";
      mirror!.style.clipPath = `inset(0 ${right.toFixed(1)}px 0 ${left.toFixed(1)}px round ${radius})`;
      mirror!.getBoundingClientRect();
      mirror!.style.transition = prev;
    } else {
      mirror!.style.clipPath = `inset(0 ${right.toFixed(1)}px 0 ${left.toFixed(1)}px round ${radius})`;
    }
  }

  function update(activeButton: HTMLButtonElement | null, instant = false): void {
    if (!activeButton) return;
    current = activeButton;
    applyClip(activeButton, instant);
    track.dataset.pillReady = "true";
  }

  function measure(): void {
    if (current && track.isConnected) applyClip(current, true);
  }

  update(current, true);

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => measure());
    ro.observe(track);
  } else {
    window.addEventListener("resize", measure);
  }

  onPageCleanup(() => {
    if (ro) {
      ro.disconnect();
      ro = null;
    } else {
      window.removeEventListener("resize", measure);
    }
  });

  if (document.fonts && "ready" in document.fonts) {
    document.fonts.ready.then(() => measure()).catch(() => {});
  }

  return { update, measure };
}
