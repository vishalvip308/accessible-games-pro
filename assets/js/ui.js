/* Small shared helpers. No framework, no dependency. */

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/* Write into the page-wide polite live region.
   Cleared first so repeated identical messages are still announced. */
export function announce(text) {
  const region = document.getElementById("live-region");
  if (!region) return;
  region.textContent = "";
  window.setTimeout(() => { region.textContent = text; }, 60);
}

/* Status line inside the admin panel. */
export function setStatus(element, text, isError = false) {
  if (!element) return;
  element.textContent = text;
  element.classList.toggle("is-error", Boolean(isError));
}

/* "14 December 2026" style parts for the given language. */
export function localeFor(lang) {
  return lang === "hi" ? "hi-IN" : lang === "ur" ? "ur-PK" : "en-IN";
}

export function formatDate(date, lang) {
  return new Intl.DateTimeFormat(localeFor(lang), {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(date);
}

export function formatTime(date, lang) {
  return new Intl.DateTimeFormat(localeFor(lang), {
    hour: "numeric", minute: "2-digit", hour12: true
  }).format(date);
}

export function formatNumber(value, lang) {
  return new Intl.NumberFormat(localeFor(lang)).format(value);
}

export function isVisible(element) {
  if (!element) return false;
  const style = window.getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden") return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}
