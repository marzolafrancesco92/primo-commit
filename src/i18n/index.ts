// src/i18n/index.ts
// Dizionari dei testi fissi del sito. L'italiano (it.json) è l'unica fonte:
// en.json e bg.json vengono generati da scripts/translate-ui.mjs.
import it from './it.json';
import en from './en.json';
import bg from './bg.json';

export const LANGS = ['it', 'en', 'bg'] as const;
export type Lang = (typeof LANGS)[number];

export const SITE = 'https://marzolamusic.com';
export const PATHS: Record<Lang, string> = { it: '/', en: '/en/', bg: '/bg/' };
export const OG_LOCALE: Record<Lang, string> = { it: 'it_IT', en: 'en_US', bg: 'bg_BG' };

const dicts: Record<Lang, Record<string, string>> = { it, en, bg };

export function getDict(lang: Lang) {
  const t = (key: string, vars?: Record<string, string | number>) => {
    let s = dicts[lang][key] ?? dicts.it[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
  t.has = (key: string) => key in dicts[lang] || key in dicts.it;
  return t;
}
