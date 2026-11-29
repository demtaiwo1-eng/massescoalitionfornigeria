import Link from "@/components/site-link";
import { ArrowRight, ArrowUpRight, Search, ShieldCheck, Newspaper } from "lucide-react";
import MobileNavigation from "../components/mobile-navigation";
import PublicArticles from "../components/public-articles";
import { newsStories } from "@/data/news-stories";
import { newsSlug } from "@/lib/news-slug";
import AdvertisementStrip from "@/components/advertisement-strip";
import NewsStoryLink from "@/components/news-story-link";
import NewsScrollRestoration from "@/components/news-scroll-restoration";

const sections = ["Politics", "Economy", "Security", "World", "Culture", "Society", "Education", "Health"];
const flagTone = (flag: string) => flag.startsWith("Allegations")
  ? "source-flag source-flag-alert"
  : flag === "Campaign material" ? "source-flag source-flag-campaign" : "source-flag";

export default function HomePage() {
  
  return (
    <main className="mcn-home">
      <NewsScrollRestoration />
      <div className="topline"><div className="wrap topline-inner"><span>Independent journalism. Public interest first.</span><span>Nigeria · English</span></div></div>
      <header className="header wrap">
        <Link href="/" className="brand" aria-label="Masses Coalition of Nigeria home">
          <img className="mcn-logo" src="/mcnlogo.jpg" alt="Masses Coalition of Nigeria logo"/><span className="brand-copy"><em>United Voices, Stronger Nigeria.</em></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/latest/">Latest</Link>
          {sections.map((section) => <Link key={section} href={`/category/${section.toLowerCase()}/`}>{section}</Link>)}
        </nav>
        <div className="header-actions"><Link className="icon-link" href="/search/" aria-label="Search"><Search size={19}/></Link><Link className="text-button source-desk-header-link" href="/#explore-news">Explore News</Link><Link className="staff-link" href="/newsroom/sign-in/">Newsroom <ArrowRight size={15}/></Link><MobileNavigation/></div>
      </header>

      <section className="wrap section-block explore-news-section" id="explore-news">
        <div className="section-heading"><div><div className="eyebrow">LATEST NEWS & DEVELOPMENTS</div><h1>Explore <em>News.</em></h1></div><span className="explore-news-count">{newsStories.length} stories</span></div>
        <div className="explore-news-intro"><p>Browse the latest stories across politics, the economy, security, society and more. Each item includes a short summary, publication date, category and a dedicated MCN story page.</p></div>
        <div className="home-source-disclaimer"><ShieldCheck size={18}/><p><strong>Editorial note:</strong> These collected reports are presented for discovery and further reading. MCN newsroom publication is separate and requires independent editorial review, verification and approval.</p></div>
        <div className="mcn-frontpage-bar"><span className="mcn-frontpage-live"><i/> NEWSROOM LIVE</span><span>Independent coverage from across Nigeria</span><span className="mcn-frontpage-date">{new Date().toLocaleDateString("en-NG", {weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Africa/Lagos"})}</span></div>
        {newsStories[0] && <div className="mcn-frontpage-lead-grid">
          <article className="mcn-frontpage-lead">
            <NewsStoryLink className="mcn-frontpage-lead-image" href={`/news/${newsSlug(newsStories[0].title)}/`}><img src={newsStories[0].imageUrl} alt={newsStories[0].title}/><span>TOP STORY</span></NewsStoryLink>
            <div className="mcn-story-meta"><span>{newsStories[0].category}</span><time>{new Date(newsStories[0].publishedAt).toLocaleDateString("en-NG",{day:"numeric",month:"short",year:"numeric",timeZone:"Africa/Lagos"})}</time></div>
            <h2><NewsStoryLink href={`/news/${newsSlug(newsStories[0].title)}/`}>{newsStories[0].title}</NewsStoryLink></h2>
            <p>{newsStories[0].summary}</p>
            <NewsStoryLink className="mcn-read-link" href={`/news/${newsSlug(newsStories[0].title)}/`}>Read story on MCN <ArrowUpRight size={15}/></NewsStoryLink>
          </article>
          <aside className="mcn-frontpage-briefing">
            <div className="mcn-frontpage-briefing-head"><strong>MORE HEADLINES</strong><Link href="/latest/">MCN newsroom <ArrowRight size={14}/></Link></div>
            {newsStories.slice(1,6).map((story,index)=><article className="mcn-frontpage-brief-item" key={story.url}>
              <span className="mcn-frontpage-brief-number">{String(index+1).padStart(2,"0")}</span>
              <div><div className="mcn-story-meta"><span>{story.category}</span><time>{new Date(story.publishedAt).toLocaleDateString("en-NG",{day:"numeric",month:"short",timeZone:"Africa/Lagos"})}</time></div><h3><NewsStoryLink href={`/news/${newsSlug(story.title)}/`}>{story.title}</NewsStoryLink></h3></div>
            </article>)}
          </aside>
        </div>}
        <AdvertisementStrip placement="homepage-top" />
        <div className="mcn-frontpage-ticker"><strong><i/> DEVELOPING</strong><div>{newsStories.slice(0,8).map((story)=><NewsStoryLink key={story.url} href={`/news/${newsSlug(story.title)}/`}>{story.title}</NewsStoryLink>)}</div><Link href="/#explore-news">All updates <ArrowRight size={14}/></Link></div>
        <nav className="mcn-frontpage-topics" aria-label="Browse news categories"><strong>IN THIS EDITION</strong>{sections.map((section)=><Link key={section} href={`/category/${section.toLowerCase()}/`}>{section} <ArrowUpRight size={12}/></Link>)}<Link href="/search/">Search all <Search size={12}/></Link></nav>
        <div className="mcn-frontpage-grid-heading"><div><span className="eyebrow">THE NEWS AGENDA</span><h2>All the latest <em>headlines.</em></h2></div><span>{newsStories.length} REPORTS · UPDATED DAILY</span></div>
        <div className="explore-news-grid">
          {newsStories.map((story, index) => <article className="explore-news-card" key={story.url}>
            {story.imageUrl && <NewsStoryLink className="explore-news-image" href={`/news/${newsSlug(story.title)}/`} aria-label={`Open original report: ${story.title}`}><img src={story.imageUrl} alt={story.title} loading={index < 6 ? "eager" : "lazy"} decoding="async"/></NewsStoryLink>}
            <div className="mcn-story-meta"><span>{story.category}</span><time dateTime={story.publishedAt}>{new Date(story.publishedAt).toLocaleDateString("en-NG", {day:"numeric",month:"short",year:"numeric",timeZone:"Africa/Lagos"})}</time></div>
            <h2><NewsStoryLink href={`/news/${newsSlug(story.title)}/`}>{story.title}</NewsStoryLink></h2>
            <p>{story.summary}</p>
            <div className="explore-news-card-bottom"><span className={flagTone(story.flag)}>{story.flag}</span><NewsStoryLink className="mcn-read-link" href={`/news/${newsSlug(story.title)}/`}>Read story on MCN <ArrowUpRight size={15}/></NewsStoryLink></div>
          </article>)}
        </div>
      </section>

      <AdvertisementStrip placement="homepage-mid" />
      <section className="wrap section-block home-published-section"><div className="section-heading"><div><div className="eyebrow">ORIGINAL MCN REPORTING</div><h2>Published by <em>our newsroom.</em></h2></div><Link href="/latest/" className="text-button">All published stories <ArrowRight size={16}/></Link></div><PublicArticles limit={3}/></section>
      <section className="wrap section-block">
        <div className="section-heading"><div><div className="eyebrow">EXPLORE OUR COVERAGE</div><h2>Stories across <em>every sector.</em></h2></div><Link href="/categories/" className="text-button">All categories <ArrowRight size={16}/></Link></div>
        <div className="category-grid">{sections.map((s, i) => <Link className="category-card" key={s} href={`/category/${s.toLowerCase()}/`}><span className="category-number">0{i+1}</span><strong>{s}</strong><ArrowRight size={17}/></Link>)}</div>
      </section>
      <section className="editorial-band"><div className="wrap editorial-inner"><div className="editorial-icon"><Newspaper size={25}/></div><div><div className="eyebrow">OUR EDITORIAL STANDARD</div><h2>Facts before noise. <em>People before power.</em></h2><p>We are committed to original reporting, transparent sourcing, corrections when needed and a clear separation between fact and opinion.</p></div><Link className="light-button" href="/editorial-policy/">Read our principles <ArrowRight size={16}/></Link></div></section>
      <footer><div className="wrap footer-main"><div className="brand footer-brand"><img className="mcn-logo" src="/mcnlogo.jpg" alt="Masses Coalition of Nigeria logo"/><span className="brand-copy"><em>United Voices, Stronger Nigeria.</em></span></div><div className="footer-about">An independent Nigerian publication committed to public-interest journalism and accountable storytelling.</div><div className="footer-links"><Link href="/about/">About</Link><Link href="/editorial-policy/">Editorial policy</Link><Link href="/corrections/">Corrections</Link><Link href="/privacy/">Privacy</Link><Link href="/terms/">Terms</Link><Link href="/contact/">Contact</Link><Link href="/access/activate/">Activate access</Link><Link href="/#explore-news">Explore News</Link><Link href="/newsroom/sign-in/">Newsroom sign in</Link></div></div><div className="wrap footer-bottom"><span>© {new Date().getFullYear()} Masses Coalition of Nigeria</span><span>Independent. Responsible. For the people.</span></div></footer>
    </main>
  );
}
