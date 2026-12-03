// Content loading for public pages.
// Tries MongoDB first; on any failure (no MONGODB_URI, DB down, empty
// collections) falls back to the real seed data so the site always renders.
import { cache } from 'react';
import { dbConnect } from './db';
import {
  ArticleModel,
  CertificationModel,
  EducationModel,
  ExperienceModel,
  FaqModel,
  ProfileModel,
  ProjectModel,
  ServiceModel,
  SettingModel,
  SkillModel,
} from './models';
import { seedContent } from './seed-data';
import { mergeSettings, SITE_DEFAULTS, type SiteSettings } from './site-settings';
import type { ArticleItem, SiteContent } from './types';

function plain<T>(docs: unknown[]): T[] {
  return (docs as Array<Record<string, unknown>>).map((d) => {
    const { _id, __v, createdAt, updatedAt, ...rest } = d;
    return { ...rest, _id: _id ? String(_id) : undefined } as T;
  });
}

function sortByOrder<T extends { order?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

// Once the database has a profile it is the only source: an empty section
// means the admin emptied it, so the seed text must not come back.
export const getContent = cache(async (): Promise<SiteContent> => {
  try {
    const conn = await dbConnect();
    if (!conn) return seedContent;
    const [site, profile, skills, experience, projects, services, education, certifications, articles, faqs] =
      await Promise.all([
        SettingModel.findOne().lean(),
        ProfileModel.findOne().lean(),
        SkillModel.find().lean(),
        ExperienceModel.find().lean(),
        ProjectModel.find().lean(),
        ServiceModel.find().lean(),
        EducationModel.find().lean(),
        CertificationModel.find().lean(),
        ArticleModel.find().lean(),
        FaqModel.find().lean(),
      ]);
    const live = Boolean(profile);
    const pick = <T extends { order?: number }>(docs: unknown[], seed: T[]): T[] =>
      docs.length || live ? sortByOrder(plain<T>(docs)) : seed;
    return {
      site: site ? mergeSettings(plain<Record<string, unknown>>([site])[0]) : SITE_DEFAULTS,
      // Merged over the seed so an old profile missing newer fields still renders.
      profile: profile
        ? { ...seedContent.profile, ...plain<SiteContent['profile']>([profile])[0] }
        : seedContent.profile,
      skills: pick(skills, seedContent.skills),
      experience: pick(experience, seedContent.experience),
      projects: pick(projects, seedContent.projects),
      services: pick(services, seedContent.services),
      education: pick(education, seedContent.education),
      certifications: pick(certifications, seedContent.certifications),
      articles: pick(articles, seedContent.articles),
      faqs: pick(faqs, seedContent.faqs),
    };
  } catch (err) {
    console.error('getContent failed, using seed fallback:', (err as Error).message);
    return seedContent;
  }
});

/** How many articles show before "Load more". */
export function articlesInitial(site: SiteSettings): number {
  return Math.min(Math.max(Math.round(Number(site.articlesCount)) || 4, 1), 12);
}

/** Articles for the home page: live from dev.to (1h cache) or the admin list. */
export async function getArticles(): Promise<ArticleItem[]> {
  const { site, articles } = await getContent();
  const count = Math.max(articlesInitial(site), Math.min(Math.round(Number(site.articlesMax)) || 12, 24));
  const own = articles.filter((a) => a.published !== false).slice(0, count);
  if (site.articlesSource === 'database' || !site.devtoUsername) return own;
  try {
    const res = await fetch(
      `https://dev.to/api/articles?username=${encodeURIComponent(site.devtoUsername)}&per_page=${count}`,
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) throw new Error(`dev.to ${res.status}`);
    const data = (await res.json()) as Record<string, unknown>[];
    if (!Array.isArray(data) || data.length === 0) throw new Error('empty dev.to response');
    data.sort(
      (a, b) => new Date(String(b.published_at || 0)).getTime() - new Date(String(a.published_at || 0)).getTime(),
    );
    return data.map((a, i) => {
      const title = String(a.title || '');
      let description = String(a.description || '').trim();
      // dev.to often repeats the title at the start of the description.
      if (title && description.startsWith(title)) description = description.slice(title.length).trim();
      // What is left can be a few cut-off words; no text looks better then.
      if (description.length < 40) description = '';
      return {
        title,
        url: String(a.url || ''),
        coverImage: String(a.cover_image || a.social_image || ''),
        publishedAt: String(a.published_at || '').slice(0, 10),
        description,
        tags: Array.isArray(a.tag_list) ? (a.tag_list as string[]) : [],
        readingTimeMinutes: Number(a.reading_time_minutes || 1),
        order: i + 1,
        published: true,
      };
    });
  } catch {
    return own;
  }
}
