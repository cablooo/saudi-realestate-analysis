import { useSyncExternalStore } from 'react';

export type ThemePref = 'system' | 'light' | 'dark';

const KEY = 'murabba.theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

let pref: ThemePref = (() => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
})();

const emit = () => listeners.forEach((l) => l());
media.addEventListener('change', emit);

export function setThemePref(next: ThemePref) {
  pref = next;
  try {
    if (next === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  } catch {
    // storage blocked: the choice still applies for this visit
  }
  if (next === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = next;
  emit();
}

const snapshot = () => `${pref}:${pref === 'system' ? (media.matches ? 'dark' : 'light') : pref}`;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The selected theme preference and whether dark colours are in effect. */
export function useTheme() {
  const [p, resolved] = useSyncExternalStore(subscribe, snapshot).split(':');
  return { pref: p as ThemePref, dark: resolved === 'dark' };
}
