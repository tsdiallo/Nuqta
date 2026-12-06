"use client";

import { useEffect } from "react";
import { DIRECTIONS, isBackKey, isPlayPauseKey, isTvMode, pickNext } from "@/features/tv";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, iframe, [tabindex]:not([tabindex="-1"])';
const TYPING = /^(?:INPUT|TEXTAREA|SELECT)$/;

// With a remote, the arrows move from one button or link to the nearest in that direction, OK
// presses it (the browser does that), Back closes the open window or goes back a page, and
// Play/Pause drives the recitation. Only in « Affichage TV ».
export function TvRemote() {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!isTvMode() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const active = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;

      if (isPlayPauseKey(event)) {
        const play = document.querySelector<HTMLButtonElement>('[role="toolbar"][aria-label="Récitation"] button');
        if (play) { event.preventDefault(); play.click(); }
        return;
      }

      if (isBackKey(event)) {
        if (active && TYPING.test(active.tagName) && event.key !== "Escape") return;
        const close = openDialog()?.querySelector<HTMLElement>('button[aria-label^="Fermer"], button[aria-label^="Annuler"]');
        if (close) { event.preventDefault(); close.click(); return; }
        if (event.key === "Escape" && location.pathname !== "/") { event.preventDefault(); history.back(); }
        return;
      }

      const direction = DIRECTIONS[event.key];
      if (!direction) return;
      // Typing: the arrows move the caret (left, right) or open the list (select).
      if (active && (active.tagName === "SELECT" || (TYPING.test(active.tagName) && (direction === "left" || direction === "right")))) return;

      // A modal window keeps the focus inside it; a floating one (the favorite recitation) does not.
      const scope = openDialog(true) ?? document;
      const candidates = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => element !== active && visible(element));
      if (!active || !scope.contains(active)) {
        // First press: start from the page's first control in view, or the current tab.
        const start = candidates.find((element) => element.matches("main *") && inView(element)) ?? document.querySelector<HTMLElement>('nav [aria-current="page"]');
        if (start) { event.preventDefault(); focus(start); }
        return;
      }

      const from = active.getBoundingClientRect();
      const next = pickNext(from, candidates.map((element) => withBox(element)), direction)?.element ?? null;
      // Nothing that way, or far away: read on by scrolling, as with a long surah.
      const far = next && (direction === "down" ? next.getBoundingClientRect().top > innerHeight * 1.5 : direction === "up" ? next.getBoundingClientRect().bottom < -innerHeight * 0.5 : false);
      event.preventDefault();
      if (next && !far) focus(next);
      else if (direction === "down" || direction === "up") window.scrollBy({ top: (direction === "down" ? 1 : -1) * innerHeight * 0.6 / zoom() });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}

function openDialog(modalOnly = false): HTMLElement | null {
  const selector = modalOnly ? '[aria-modal="true"], dialog:modal' : '[role="dialog"], [role="alertdialog"], dialog[open]';
  const dialogs = [...document.querySelectorAll<HTMLElement>(selector)].filter(visible);
  return dialogs.at(-1) ?? null;
}

function visible(element: HTMLElement) {
  if (element.closest('[aria-hidden="true"], [inert]')) return false;
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = getComputedStyle(element);
  return style.visibility !== "hidden" && style.display !== "none";
}

function inView(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < innerHeight;
}

function withBox(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return { element, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
}

function focus(element: HTMLElement) {
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: "nearest", inline: "nearest" });
  // Keep some room around the focused element, so what comes next is visible too.
  const rect = element.getBoundingClientRect();
  const margin = innerHeight * 0.2;
  if (rect.bottom > innerHeight - margin) window.scrollBy({ top: (rect.bottom - innerHeight + margin) / zoom() });
  else if (rect.top < margin) window.scrollBy({ top: (rect.top - margin) / zoom() });
}

const zoom = () => Number(document.documentElement.style.zoom) || 1;
