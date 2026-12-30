import { getCollection } from 'astro:content';
export async function GET() {
  const paths = ['', 'card/', 'play/', 'privacy/', ...(await getCollection('projects')).map((p) => `projects/${p.id}/`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>https://rubyat.me/${p}</loc></url>`).join('')}</urlset>`);
}
