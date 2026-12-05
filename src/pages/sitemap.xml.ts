import type { APIRoute } from 'astro';
import { LANGS, PATHS, SITE } from '../i18n';

export const prerender = false;

export const GET: APIRoute = () => {
  const alternates = [...LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${PATHS[l]}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`].join('');
  const urls = LANGS.map((l) => `<url><loc>${SITE}${PATHS[l]}</loc>${alternates}</url>`).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
