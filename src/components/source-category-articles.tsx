import Link from "@/components/site-link";
import { newsStories } from "@/data/news-stories";
import { newsSlug } from "@/lib/news-slug";

export default function SourceCategoryArticles({ category }: { category: string }) {
  const stories = newsStories
    .filter((story) => story.category.toLowerCase() === category.toLowerCase())
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  if (!stories.length) return null;

  return (
    <section className="source-category-section" aria-labelledby="source-category-heading">
      <div className="section-heading">
        <div>
          <div className="eyebrow">EXPLORE NEWS · SOURCE DESK</div>
          <h2 id="source-category-heading">Collected reports in <em>{category}</em></h2>
        </div>
        <span>{stories.length} reports</span>
      </div>
      <div className="explore-news-grid">
        {stories.map((story) => (
          <article className="explore-news-card" key={story.url}>
            {story.imageUrl && <Link className="explore-news-image" href={`/news/${newsSlug(story.title)}/`}>
              <img src={story.imageUrl} alt={story.title} loading="lazy" decoding="async" />
            </Link>}
            <div className="mcn-story-meta">
              <span>{story.category}</span>
              <time dateTime={story.publishedAt}>{new Date(story.publishedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" })}</time>
            </div>
            <h2><Link href={`/news/${newsSlug(story.title)}/`}>{story.title}</Link></h2>
            <p>{story.summary}</p>
            <div className="explore-news-card-bottom">
              <span className="source-flag">{story.flag}</span>
              <Link className="mcn-read-link" href={`/news/${newsSlug(story.title)}/`}>Read story on MCN</Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
