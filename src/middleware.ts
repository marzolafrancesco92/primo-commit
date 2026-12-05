// src/middleware.ts
// Sulla home "/" (e solo lì) sceglie la lingua:
//   1. se il visitatore ha già scelto una lingua (cookie "lang"), la usa;
//   2. altrimenti usa il paese rilevato da Cloudflare (header CF-IPCountry):
//      Italia → italiano, Bulgaria → bulgaro, tutto il resto → inglese.
// I motori di ricerca e le anteprime social NON vengono mai reindirizzati,
// così Google indicizza ogni lingua al suo indirizzo.
import { defineMiddleware } from 'astro:middleware';

const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|linkedin|embedly|lighthouse|headless|preview|gptbot|claude|perplexity/i;

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url);
  if (url.pathname !== '/') return next();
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
