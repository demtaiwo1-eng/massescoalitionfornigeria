import type { Metadata } from "next";
import Link from "@/components/site-link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { newsStories } from "@/data/news-stories";
import { newsSlug } from "@/lib/news-slug";
import AdvertisementStrip from "@/components/advertisement-strip";

export const dynamicParams = false;
export function generateStaticParams() {
  return newsStories.map((story) => ({ slug: newsSlug(story.title) }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const story = newsStories.find((item) => newsSlug(item.title) === slug);
  return story ? { title: story.title, description: story.summary, openGraph: { title: story.title, description: story.summary, images: story.imageUrl ? [story.imageUrl] : [] } } : {};
}

export default async function NewsStoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = newsStories.findIndex((item) => newsSlug(item.title) === slug);
  if (index < 0) notFound();
  const story = newsStories[index];
  const more = newsStories.filter((_, i) => i !== index).slice(0, 6);
  return <main className="mcn-article-page">
    <div className="topline"><div className="wrap topline-inner"><span>Independent journalism. Public interest first.</span><span>Masses Coalition of Nigeria</span></div></div>
    <header className="header wrap mcn-article-header">
      <Link href="/" className="brand" aria-label="MCN home"><img className="mcn-logo" src="/mcnlogo.jpg" alt="Masses Coalition of Nigeria logo"/><span className="brand-copy"><strong>MASSES COALITION</strong><small>OF NIGERIA</small><em>United Voices, Stronger Nigeria.</em></span></Link>
      <nav className="source-desk-nav"><Link href="/source-desk/">Explore News</Link><Link href="/contact/">Send a tip</Link></nav>
    </header>
    <div className="wrap mcn-article-back"><Link href="/source-desk/"><ArrowLeft size={16}/> Back to all news</Link><span>MCN · {story.category}</span></div>
    <article className="wrap mcn-article-layout">
      <div className="mcn-article-main">
        <div className="eyebrow">EXPLORE NEWS · {story.category.toUpperCase()}</div>
        <h1>{story.title}</h1>
        <div className="mcn-article-meta"><time dateTime={story.publishedAt}>{new Date(story.publishedAt).toLocaleDateString("en-NG",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Africa/Lagos"})}</time><span className="source-flag">{story.flag}</span></div>
        {story.imageUrl && <img className="mcn-article-image" src={story.imageUrl} alt={story.title}/>}
        <div className="mcn-article-body"><p className="mcn-article-summary">{story.summary}</p><p>This story is part of the MCN Explore News collection. It is presented as a concise report summary for readers in one place. It should not be mistaken for an independently reported MCN investigation or a full reproduction of the original publisher’s article.</p></div>
        <div className="mcn-article-editorial"><ShieldCheck size={20}/><p><strong>Editorial transparency:</strong> {story.flag}. The claims and details in this report require independent verification and editorial review before being treated as established facts or republished as MCN original journalism.</p></div>
        <div className="mcn-article-pagination">
          {index < newsStories.length - 1 ? <Link href={`/news/${newsSlug(newsStories[index + 1].title)}/`}><ArrowLeft size={16}/> Previous story</Link> : <span/>}
          {index > 0 ? <Link href={`/news/${newsSlug(newsStories[index - 1].title)}/`}>Next story <ArrowRight size={16}/></Link> : <span/>}
        </div>
      </div>
      <aside className="mcn-article-aside"><div className="mcn-article-aside-title">MORE NEWS</div>{more.map((item) => <article key={item.url}><span>{item.category}</span><h3><Link href={`/news/${newsSlug(item.title)}/`}>{item.title}</Link></h3><Link className="mcn-read-link" href={`/news/${newsSlug(item.title)}/`}>Read story <ArrowUpRight size={14}/></Link></article>)}</aside>
    </article>
    <AdvertisementStrip placement="article-mid" />
    <section className="wrap mcn-article-more"><div className="section-heading"><div><div className="eyebrow">KEEP READING</div><h2>More <em>stories.</em></h2></div><Link className="text-button" href="/source-desk/">All news <ArrowRight size={16}/></Link></div><div className="mcn-article-more-grid">{more.map((item) => <article key={item.url}>{item.imageUrl && <Link href={`/news/${newsSlug(item.title)}/`}><img src={item.imageUrl} alt={item.title} loading="lazy"/></Link>}<span>{item.category}</span><h3><Link href={`/news/${newsSlug(item.title)}/`}>{item.title}</Link></h3></article>)}</div></section>
    <footer className="source-desk-bottom"><div className="wrap"><span>© {new Date().getFullYear()} Masses Coalition of Nigeria</span><Link href="/">MCN home</Link></div></footer>
  </main>;
}
