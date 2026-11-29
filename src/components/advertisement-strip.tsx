import fs from "node:fs";
import path from "node:path";
import Link from "@/components/site-link";

type Ad = { file: string; title?: string; advertiser?: string; href?: string; alt?: string };
const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

function getAds(): Ad[] {
  const directory = path.join(process.cwd(), "public", "advertisements");
  if (!fs.existsSync(directory)) return [];
  const files = fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name);
  let manifest: Ad[] = [];
  const manifestPath = path.join(directory, "manifest.json");
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (Array.isArray(parsed)) manifest = parsed.filter((item) => item && typeof item.file === "string");
    } catch { /* Invalid manifest: still show uploaded images with safe defaults. */ }
  }
  return files.map((file) => {
    const details = manifest.find((item) => item.file === file);
    const fallback = path.basename(file, path.extname(file)).replace(/[-_]+/g, " ");
    return { file, title: details?.title || fallback, advertiser: details?.advertiser || "Advertiser", href: details?.href || "/contact/?subject=advertising", alt: details?.alt || details?.title || fallback };
  });
}

export default function AdvertisementStrip({ placement }: { placement: string }) {
  const ads = getAds();
  return <section className="mcn-advert-strip wrap" aria-label="Sponsored advertisements" data-placement={placement}>
    <div className="mcn-advert-heading"><span>ADVERTISEMENT</span><span>Promote your product or service with MCN</span></div>
    <div className="mcn-advert-grid">{ads.length ? ads.map((ad) => <Link className="mcn-advert-card" href={ad.href || "/contact/?subject=advertising"} key={ad.file}>
      <img src={`/advertisements/${encodeURIComponent(ad.file)}`} alt={ad.alt || ad.title || "Sponsored advert"} loading="lazy"/>
      <span><small>{ad.advertiser}</small><strong>{ad.title}</strong></span>
    </Link>) : <Link className="mcn-advert-placeholder" href="/contact/?subject=advertising">
      <span className="mcn-advert-placeholder-mark">MCN</span>
      <span><small>ADVERTISE WITH MCN</small><strong>Put your product or service in front of our readers.</strong><em>Enquire about advertising <span aria-hidden="true">→</span></em></span>
    </Link>}</div>
  </section>;
}
