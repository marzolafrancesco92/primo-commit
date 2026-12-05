// scripts/seed-settings.mjs
// Crea in Sanity il documento "Impostazioni sito" con i testi attuali (Chi sono + video)
// e li traduce subito in inglese e bulgaro.
//
// Uso (nello stesso terminale, senza spazi attorno al "="):
//   export SANITY_WRITE_TOKEN="..."
//   export ANTHROPIC_API_KEY="..."
//   node scripts/seed-settings.mjs
import { createClient } from '@sanity/client';
import { createHash } from 'node:crypto';

const { SANITY_WRITE_TOKEN, ANTHROPIC_API_KEY } = process.env;
if (!SANITY_WRITE_TOKEN || !ANTHROPIC_API_KEY) { console.error('Mancano SANITY_WRITE_TOKEN o ANTHROPIC_API_KEY'); process.exit(1); }

const client = createClient({ projectId: 'lhbgjyme', dataset: 'production', apiVersion: '2024-01-01', token: SANITY_WRITE_TOKEN, useCdn: false });

const source = {
  aboutHeading: 'Comporre significa',
  aboutHeadingAccent: 'dare forma al tempo.',
  aboutBody: 'Sono Francesco Marzola, compositore italiano specializzato in musica per cinema e videogiochi. Compongo, orchestro e dirigo, lavorando con registi e team creativi fin dalle prime fasi del progetto.',
  quote: '“La musica ha la straordinaria capacità di evocare emozioni, come la magia delle immagini in movimento.”',
  videoTitle: 'Registrazione orchestrale in azione',
};

async function translate(lang) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001', max_tokens: 2000,
      system: `Translate each JSON value from Italian to ${lang}. Warm, professional tone. Reply with ONLY a JSON object with the same keys.`,
      messages: [{ role: 'user', content: JSON.stringify(source) }],
    }),
  });
  if (!res.ok) throw new Error(`Claude ${res.status}: ${await res.text()}`);
  const t = (await res.json()).content[0].text;
  return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
}

const [en, bg] = await Promise.all([translate('English'), translate('Bulgarian')]);
const sourceHash = createHash('sha256').update(JSON.stringify(source)).digest('hex');

await client.createOrReplace({
  _id: 'siteSettings',
  _type: 'siteSettings',
  ...source,
  quoteAuthor: 'Igor Stravinsky',
  videoUrl: 'https://youtu.be/8EjGLO8sm2A',
  translations: { en, bg, sourceHash },
});
console.log('Fatto: documento "Impostazioni sito" creato con le traduzioni.');
