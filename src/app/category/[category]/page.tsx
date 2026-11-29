import Link from "@/components/site-link";
import { notFound } from "next/navigation";
import SourceCategoryArticles from "@/components/source-category-articles";
import PublicArticles from "@/components/public-articles";

const categories = ["politics", "economy", "security", "education", "health", "society", "world", "culture"];

export function generateStaticParams() {
  return categories.map((category) => ({ category }));
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category: rawCategory } = await params;
  const category = rawCategory.toLowerCase();
  if (!categories.includes(category)) notFound();

  const title = category[0].toUpperCase() + category.slice(1);
  return (
    <main className="subpage">
      <div className="subpage-top">
        <div className="wrap">
          <Link href="/" className="back-link">← Back to homepage</Link>
          <div className="eyebrow">MASSES COALITION OF NIGERIA · NEWS CATEGORY</div>
          <h1>{title} News</h1>
          <p>Latest reports, updates and public-interest coverage in {title.toLowerCase()}.</p>
        </div>
      </div>
      <div className="wrap subpage-content">
        <SourceCategoryArticles category={title} />
        <section aria-label={title + " newsroom publications"}>
          <div className="section-heading">
            <div>
              <div className="eyebrow">ORIGINAL MCN REPORTING</div>
              <h2>Latest <em>{title.toLowerCase()} stories</em></h2>
            </div>
          </div>
          <PublicArticles category={title} limit={12} paginate />
        </section>
        <div className="subpage-foot">
          <Link href="/categories/">All categories</Link>
          <Link href="/latest/">Latest news</Link>
          <Link href="/editorial-policy/">Editorial policy</Link>
        </div>
      </div>
    </main>
  );
}
