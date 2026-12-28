/**
 * Preferências visuais do usuário (Tema + Animações).
 *
 * - Animações ficam LIGADAS por padrão (`full`), exceto quando o usuário
 *   desativa manualmente (`cinevee.motion = "reduced"`) ou o sistema pede
 *   `prefers-reduced-motion: reduce` sem escolha explícita salva.
 * - Dispara `cinevee:motion-change` e `cinevee:theme-change` para que
 *   utilitários ativos (`rAF`, parallax, tilt, thread) reajam sem reload.
 */
export type ThemePreference = "dark" | "cinevee-light";
export type MotionPreference = "full" | "reduced";

export const THEME_STORAGE_KEY = "cinevee.theme";
export const MOTION_STORAGE_KEY = "cinevee.motion";

export function getThemePreference(): ThemePreference {
  const attr = document.documentElement.dataset.theme;
  return attr === "cinevee-light" ? "cinevee-light" : "dark";
}

export function isMotionReduced(): boolean {
  const attr = document.documentElement.dataset.motion;
  if (attr === "reduced") return true;
  if (attr === "full") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setThemePreference(theme: ThemePreference): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "cinevee-light" ? "#f4f0e8" : "#090c12");
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage indisponível (modo privado estrito) — mantém em memória.
  }
  document.dispatchEvent(new CustomEvent("cinevee:theme-change", { detail: { theme } }));
}

export function setMotionPreference(motion: MotionPreference): void {
  document.documentElement.dataset.motion = motion;
  try {
    localStorage.setItem(MOTION_STORAGE_KEY, motion);
  } catch {
    // Storage indisponível — mantém em memória.
  }
  document.dispatchEvent(new CustomEvent("cinevee:motion-change", { detail: { motion } }));
}

export function onMotionChange(callback: (reduced: boolean) => void): () => void {
  const customHandler = () => callback(isMotionReduced());
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mqHandler = () => {
    if (!document.documentElement.dataset.motion) {
      callback(isMotionReduced());
    }
  };
  document.addEventListener("cinevee:motion-change", customHandler);
  mq.addEventListener("change", mqHandler);
  return () => {
    document.removeEventListener("cinevee:motion-change", customHandler);
    mq.removeEventListener("change", mqHandler);
  };
}
