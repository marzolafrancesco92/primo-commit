// scripts/translate-ui.mjs
// Traduce i testi fissi del sito (src/i18n/it.json) in inglese e bulgaro con Claude.
// Ritraduce SOLO le frasi italiane nuove o modificate (le riconosce da un'impronta
// salvata in src/i18n/hashes.json), quindi costa pochi centesimi e a vuoto non spende nulla.
//
// Uso:  ANTHROPIC_API_KEY="..." node scripts/translate-ui.mjs
// Se la chiave manca, lo script non fa nulla e non blocca il build.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const DIR = new URL('../src/i18n/', import.meta.url);
const read = (f, fallback) => (existsSync(new URL(f, DIR)) ? JSON.parse(readFileSync(new URL(f, DIR), 'utf8')) : fallback);
const write = (f, data) => writeFileSync(new URL(f, DIR), JSON.stringify(data, null, 2) + '\n');
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);

const it = read('it.json', {});
const dicts = { en: read('en.json', {}), bg: read('bg.json', {}) };
const hashes = read('hashes.json', {});
const NAMES = { en: 'English', bg: 'Bulgarian' };

const changed = Object.keys(it).filter((k) => hashes[k] !== hash(it[k]) || !dicts.en[k] || !dicts.bg[k]);
const removed = Object.keys(hashes).filter((k) => !(k in it));

if (!changed.length && !removed.length) {
  console.log('[i18n] Nessuna frase nuova o modificata: niente da tradurre.');
  process.exit(0);
}

const apiKey = process.env.ANTHROPIC_API_KEY;
if (changed.length && !apiKey) {
  console.warn(`[i18n] ${changed.length} frasi da tradurre ma ANTHROPIC_API_KEY non è impostata: salto la traduzione.`);
  process.exit(0);
}

async function translate(lang, entries) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4000,
      system: `You translate website copy for Francesco Marzola, an Italian film and video-game composer. Translate each JSON value from Italian to ${NAMES[lang]}. Keep the same tone (warm, professional, concise). Keep placeholders like {title} or {name} exactly as they are. Keep brand names, numbers, "·" separators and ALL-CAPS style. Reply with ONLY a JSON object with the same keys.`,
      messages: [{ role: 'user', content: JSON.stringify(entries) }],
    }),
  });
  if (!res.ok) throw new Error(`Claude ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = data.content?.[0]?.text ?? '';
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

if (changed.length) {
  const entries = Object.fromEntries(changed.map((k) => [k, it[k]]));
  for (const lang of ['en', 'bg']) {
    const out = await translate(lang, entries);
    for (const k of changed) if (typeof out[k] === 'string') dicts[lang][k] = out[k];
    console.log(`[i18n] ${lang}: tradotte ${changed.length} frasi`);
  }
}
for (const k of changed) hashes[k] = hash(it[k]);
for (const k of removed) { delete hashes[k]; delete dicts.en[k]; delete dicts.bg[k]; }

// Riscrivo en/bg nello stesso ordine di it.json
for (const lang of ['en', 'bg']) write(`${lang}.json`, Object.fromEntries(Object.keys(it).map((k) => [k, dicts[lang][k] ?? it[k]])));
write('hashes.json', Object.fromEntries(Object.keys(it).map((k) => [k, hashes[k]])));
