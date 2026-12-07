// src/middleware.ts
// Sulla home "/" (e solo lì) sceglie la lingua:
//   1. se il visitatore ha già scelto una lingua (cookie "lang"), la usa;
//   2. altrimenti usa il paese rilevato da Cloudflare (header CF-IPCountry):
//      Italia → italiano, Bulgaria → bulgaro, tutto il resto → inglese.
// I motori di ricerca e le anteprime social NON vengono mai reindirizzati,
// così Google indicizza ogni lingua al suo indirizzo.
import { defineMiddleware } from 'astro:middleware';

const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|linkedin|embedly|lighthouse|headless|preview|gptbot|claude|perplexity/i;

// Vecchie pagine reali del WordPress → 301 verso la pagina equivalente del nuovo sito.
const LEGACY_PAGES = /^\/(home|chi-sono|about|about-me|biografia|bio|contatti|contattami|contact|portfolio|progetti|projects|musica|music|lavori|works|blog|news)\/?$/i;
// Tracce tipiche di WordPress / attacchi: non esistono più → 410 Gone (Google le toglie dall'indice più in fretta di un 404).
const WP_JUNK = /^\/(wp-|xmlrpc\.php|feed|comments\/feed|category\/|tag\/|author\/|product|shop|cart|checkout|my-account|\d{4}\/\d{2}\/)/i;
const WP_QUERY = ['p', 'page_id', 'cat', 'tag', 's', 'author', 'attachment_id', 'm', 'replytocom', 'amp'];
const gone = () =>
  new Response('410 Gone', {
    status: 410,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'public, max-age=86400' },
  });

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url);

  // 1. www → dominio senza www (una sola versione canonica)
  if (url.hostname.startsWith('www.')) {
    url.hostname = url.hostname.slice(4);
    return Response.redirect(url.toString(), 301);
  }

  // 2. Vecchie pagine reali e tracce WordPress
  const lang = url.pathname.match(/^\/(en|bg)(\/.*)?$/i)?.[1]?.toLowerCase();
  const rest = lang ? (url.pathname.match(/^\/(?:en|bg)(\/.*)?$/i)?.[1] ?? '/') : url.pathname;
  if (LEGACY_PAGES.test(rest)) return Response.redirect(`${url.origin}${lang ? `/${lang}/` : '/'}`, 301);
  if (WP_JUNK.test(rest) || /\.(php|asp|aspx|jsp|cgi)$/i.test(rest)) return gone();
  if (url.pathname === '/' && WP_QUERY.some((k) => url.searchParams.has(k))) return Response.redirect(`${url.origin}/`, 301);

  // 3. Qualunque altro indirizzo inesistente → 410 invece di 404
  if (url.pathname !== '/') {
    const res = await next();
    return res.status === 404 ? gone() : res;
  }
  if (BOT.test(context.request.headers.get('user-agent') ?? '')) return next();

  let target: string | null = null;
  const cookie = context.cookies.get('lang')?.value;
  if (cookie === 'it' || cookie === 'en' || cookie === 'bg') {
    target = cookie;
  } else {
    const country = (context.request.headers.get('cf-ipcountry') ?? '').toUpperCase();
    if (country === 'IT' || country === 'SM' || country === 'VA') target = 'it';
    else if (country === 'BG') target = 'bg';
    else if (country && country !== 'XX' && country !== 'T1') target = 'en';
  }

  if (target && target !== 'it') return context.redirect(`/${target}/${url.search}`, 302);
  return next();
});
