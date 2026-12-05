// /llms.txt — scheda di presentazione pensata per ChatGPT, Claude, Perplexity & co.
// I numeri si aggiornano da soli contando i progetti in Sanity.
import type { APIRoute } from 'astro';
import { getProjects } from '../lib/sanity';
import { getDict, LANGS, PATHS, SITE, type Lang } from '../i18n';

export const prerender = false;

const NAMES: Record<Lang, string> = { it: 'Italiano', en: 'English', bg: 'Български' };

export const GET: APIRoute = async () => {
  let features = 5, shorts = 19;
  try {
    const p: { type?: string }[] = await getProjects();
    features = p.filter((x) => x.type === 'Lungometraggio').length || features;
    shorts = p.filter((x) => x.type === 'Cortometraggio').length || shorts;
  } catch {}

  const sections = LANGS.map((lang) => {
    const t = getDict(lang);
    return [
      `## ${NAMES[lang]} — ${SITE}${PATHS[lang]}`,
      '',
      t('details.profile', { features, shorts }),
      '',
      `- ${t('details.krakow')}`,
      `- ${t('details.poff')}`,
      `- ${t('details.isfmf')}`,
    ].join('\n');
  });

  const body = [
    '# Francesco Marzola',
    '',
    '> Composer for film and video games — compositore per cinema e videogiochi — композитор за кино и видеоигри.',
    '',
    ...sections.flatMap((s) => [s, '']),
    '## Links',
    '',
    '- IMDb: https://www.imdb.com/name/nm13494062/',
    '- Spotify: https://open.spotify.com/artist/19x9qN4lYMAPYatRJ1Nm0P',
    '- YouTube: https://www.youtube.com/channel/UCf5Qaoq04gfPUd8-Goy0RUw',
    '- Instagram: https://www.instagram.com/francesco_marzola/',
    '- Contact: francesco@marzolamusic.com',
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
