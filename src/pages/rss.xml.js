import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { SITE, CATEGORIES } from '../site.config';
export async function GET(context) {
  const recipes = (await getCollection('recipes')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  return rss({
    title: SITE.name, description: SITE.description, site: context.site,
    items: recipes.map((r) => ({ title: r.data.title, description: r.data.description, pubDate: r.data.date, link: `/${r.id}/`, categories: [CATEGORIES[r.data.category].name] })),
  });
}
