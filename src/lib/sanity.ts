// src/lib/sanity.ts
import { createClient } from '@sanity/client';

export const client = createClient({
  projectId: 'lhbgjyme',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: true,
});

// Traduzioni salvate dal webhook nel campo "translations"
export type Tr = { en?: Record<string, string>; bg?: Record<string, string> };

const TR = `"tr": translations{ en, bg }`;

export async function getTracks() {
  const rows = await client.fetch(`*[_type == "track" && published != false] | order(order asc) {
    _id, title, mood, instrumentation, "audioUrl": audioFile.asset->url, ${TR}
  }`);
  return rows.map((r: any) => ({
    id: r._id as string,
    title: r.title as string,
    mood: (r.mood ?? '') as string,
    instrumentation: (r.instrumentation ?? '') as string,
    src: (r.audioUrl ?? '') as string,
    tr: r.tr as Tr | undefined,
  })).filter((t: { src: string }) => t.src);
}

export async function getProjects() {
  return client.fetch(`*[_type == "project" && published != false] | order(order asc) {
    "slug": slug.current, title, year, director, type, synopsis,
    "poster": poster.asset->url, trailerUrl, ${TR}
  }`);
}

export async function getAwards() {
  return client.fetch(`*[_type == "award" && published != false] | order(order asc) {
    "slug": slug.current, name, subtitle, "logo": logo.asset->url, ${TR}
  }`);
}

// Documento unico "Impostazioni sito": Chi sono + blocco video
export async function getSettings() {
  return client.fetch(`*[_type == "siteSettings"] | order(_updatedAt desc)[0] {
    aboutHeading, aboutHeadingAccent, aboutBody, quote, quoteAuthor,
    videoTitle, videoUrl, "videoThumb": videoThumbnail.asset->url, ${TR}
  }`);
}
