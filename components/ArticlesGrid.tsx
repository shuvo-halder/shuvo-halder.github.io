// Article cards with "Load more". The "View all" link appears once every
// loaded article is on the page.
'use client';

import { useEffect, useRef, useState } from 'react';
import type { ArticleItem } from '../lib/types';

const STEP = 4;

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  // Fixed time zone: the server and the browser must print the same day.
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export default function ArticlesGrid({
  articles,
  initial,
  allUrl,
}: {
  articles: ArticleItem[];
  initial: number;
  allUrl: string;
}) {
  const [count, setCount] = useState(initial);
  const grid = useRef<HTMLDivElement>(null);
  const focusFrom = useRef<number | null>(null);

  // After "Load more", keyboard users continue at the first new article.
  useEffect(() => {
    if (focusFrom.current === null) return;
    grid.current?.querySelectorAll<HTMLElement>('.article-link')[focusFrom.current]?.focus({ preventScroll: true });
    focusFrom.current = null;
  }, [count]);

  const more = count < articles.length;

  return (
    <>
      <div id="articles-grid" className="articles-grid" ref={grid}>
        {articles.slice(0, count).map((article, i) => (
          <article key={article.url} className={`article-card ${i < initial ? 'reveal-item' : 'is-new'}`}>
            {article.coverImage && (
              <div className="article-cover-wrapper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={article.coverImage} alt="" loading="lazy" className="article-cover-img" />
              </div>
            )}
            <div className="article-content">
              <div className="article-meta-bar">
                <time className="article-date" dateTime={article.publishedAt}>
                  {formatDate(article.publishedAt)}
                </time>
                <span className="article-meta-sep" aria-hidden="true">
                  •
                </span>
                <span className="article-read-time">{article.readingTimeMinutes || 1} min read</span>
              </div>
              <h3 className="article-title">
                <a className="article-link" href={article.url} target="_blank" rel="noopener noreferrer">
                  {article.title}
                </a>
              </h3>
              {article.description && <p className="article-description">{article.description}</p>}
              {article.tags.length > 0 && (
                <div className="article-tags">
                  {article.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="article-tag">
                      {tag.startsWith('#') ? tag : `#${tag}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {(more || allUrl) && (
        <div className="articles-all-cta reveal-item">
          {more ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                focusFrom.current = count;
                setCount(Math.min(count + STEP, articles.length));
              }}
            >
              Load more
            </button>
          ) : (
            <a href={allUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary articles-view-all">
              <span>View all on dev.to</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
          )}
        </div>
      )}
    </>
  );
}
