import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchNewsletterByName, fetchPublishedNewsletters } from "@/services/blogService";
import ExpandableArticleContent from "@/components/ExpandableArticleContent";
import ArticlePhotoGallery from "@/components/ArticlePhotoGallery";
import ParentInteractions from "@/components/ParentInteractions";
import ReadingProgress from "@/components/ReadingProgress";
import SafeImage from "@/components/SafeImage";
import WavyCard from "@/components/ui/WavyCard";
import {
  ArrowLeft,
  Clock,
  Calendar,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Camera,
  Heart,
  ImageOff,
} from "lucide-react";

/** Tidy newsletter HTML: drop inline styles, body images and empty wrappers. */
function cleanBodyHtml(html) {
  if (!html || typeof html !== "string") return "";

  return html
    .replace(/\sstyle=("[^"]*"|'[^']*')/gi, "")
    .replace(/<figure[\s\S]*?<\/figure>/gi, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<\/?section[^>]*>/gi, "")
    .replace(/<\/?font[^>]*>/gi, "")
    .replace(/<p[^>]*>\s*(&nbsp;|\s)*<\/p>/gi, "")
    .replace(/<div[^>]*>\s*<\/div>/gi, "")
    .trim();
}

/** Newsletter galleries usually repeat the cover image — drop duplicates. */
function dedupeGallery(images = [], hero = "") {
  const seen = new Set([hero]);
  return images.filter((img) => {
    const src = img?.src || img;
    if (!src || seen.has(src)) return false;
    seen.add(src);
    return true;
  });
}

function initials(name = "") {
  return name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/** Neutral placeholder used when a newsletter has no cover image. */
function MediaPlaceholder({ label = "No cover photo", className = "" }) {
  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-sky-50 via-white to-sky-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 text-sky-300 dark:text-slate-600 ${className}`}
    >
      <ImageOff size={30} />
      <span className="text-[10px] font-semibold uppercase tracking-widest">
        {label}
      </span>
    </div>
  );
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const res = await fetchNewsletterByName(resolvedParams.id);
  const article = res?.article;

  if (!article) {
    return { title: "Story Not Found | Little Heroes Day Care" };
  }

  return {
    title: `${article.title} | Little Heroes Day Care`,
    description: article.excerpt,
    openGraph: {
      title: `${article.title} | Little Heroes Day Care`,
      description: article.excerpt,
      images: article.image ? [article.image] : [],
    },
  };
}

export default async function BlogPostPage({ params }) {
  const resolvedParams = await params;
  const res = await fetchNewsletterByName(resolvedParams.id);

  if (!res || !res.article) {
    notFound();
  }

  const { article } = res;

  // Related + previous/next stories from live newsletters only
  const allPostsRes = await fetchPublishedNewsletters().catch(() => ({ items: [] }));
  const candidatePool = allPostsRes?.items?.length > 0 ? allPostsRes.items : [];

  const articleId = String(article.id || resolvedParams.id);
  const currentIndex = candidatePool.findIndex(
    (a) =>
      String(a.id) === articleId ||
      a.slug === resolvedParams.id ||
      a.name === resolvedParams.id
  );

  const relatedArticles = candidatePool
    .filter(
      (a) =>
        String(a.id) !== articleId &&
        a.slug !== resolvedParams.id &&
        a.name !== resolvedParams.id
    )
    .slice(0, 3);

  const prevArticle =
    currentIndex > 0 ? candidatePool[currentIndex - 1] : null;
  const nextArticle =
    currentIndex >= 0 && currentIndex < candidatePool.length - 1
      ? candidatePool[currentIndex + 1]
      : null;

  const bodyHtml = cleanBodyHtml(article.body);
  const galleryImages = dedupeGallery(article.galleryImages || [], article.image);

  return (
    <div className="bg-white dark:bg-[#0B1120] transition-colors duration-300 min-h-screen">
      <ReadingProgress />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 lg:py-16">
        {/* Breadcrumb + Back */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-500 dark:hover:text-sky-400 transition-colors group"
          >
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
            <span>Back to All Media</span>
          </Link>

          <nav className="text-xs font-medium text-slate-400 dark:text-slate-500">
            {/* <Link href="/" className="hover:text-sky-500 transition-colors">
              Home
            </Link>
            {" / "}
            <Link href="/blog" className="hover:text-sky-500 transition-colors">
              Blog
            </Link>
            {" / "}
            <span className="text-sky-500 dark:text-sky-400 font-semibold truncate max-w-[180px] inline-block align-bottom">
              {article.audience || "Update"}
            </span> */}
          </nav>
        </div>

        {/* Article Header */}
        <header className="space-y-6 mb-10">
          <div className="flex flex-wrap items-center gap-2.5">
            {article.audience && (
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800">
                <Heart size={12} />
                {article.audience}
              </span>
            )}
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Published {article.date}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.12]">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              {article.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-5 pt-5 border-t border-slate-100 dark:border-slate-800">
            {/* Publisher */}
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-sky-400 to-cyan-500 text-white font-bold text-sm shadow-sm">
                {initials(article.author) || "LH"}
              </span>
              <div>
                <span className="block font-bold text-sm text-slate-900 dark:text-white leading-tight">
                  {article.author}
                </span>
                <span className="block text-xs text-sky-500">
                  Little Heroes Daycare
                </span>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={15} className="text-sky-400" />
                {article.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={15} className="text-amber-400" />
                {article.readTime || "3 min read"}
              </span>
              {galleryImages.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Camera size={15} className="text-emerald-400" />
                  {galleryImages.length + 1} photos
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Hero Image */}
        <figure className="relative aspect-[16/9] w-full rounded-3xl overflow-hidden shadow-xl mb-12 border border-slate-100 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
          {article.image ? (
            <>
              <SafeImage
                src={article.image}
                alt={article.title}
                fill
                priority
                unoptimized
                sizes="(max-width: 1024px) 100vw, 1100px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent pointer-events-none" />
              <figcaption className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 text-white">
                <span className="inline-flex items-center gap-2 rounded-full bg-slate-950/40 backdrop-blur-md px-3 py-1.5 text-[11px] font-semibold">
                  <Camera size={12} />
                  Little Heroes{article.audience ? ` · ${article.audience}` : ""}
                </span>
                <span className="hidden sm:inline-flex rounded-full bg-slate-950/40 backdrop-blur-md px-3 py-1.5 text-[11px] font-semibold">
                  {article.date}
                </span>
              </figcaption>
            </>
          ) : (
            <MediaPlaceholder label="No cover photo" />
          )}
        </figure>

        {/* Body */}
        <article className="min-w-0">
            <ExpandableArticleContent
              title={article.title}
              bodyHtml={bodyHtml || "<p>More details coming soon.</p>"}
              keyTakeaways={article.keyTakeaways || []}
              expandableSections={article.expandableSections || []}
            />

            {galleryImages.length > 0 && (
              <ArticlePhotoGallery images={galleryImages} title={article.title} />
            )}

            {/* Publisher card */}
            <div className="mt-14">
              <WavyCard className="!p-6 sm:!p-8">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
                  <div className="w-16 h-16 rounded-full relative shadow-md border-2 border-sky-200 flex-shrink-0 bg-gradient-to-br from-sky-400 to-cyan-500 text-white flex items-center justify-center text-lg font-bold">
                    {initials(article.author) || "LH"}
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-500">
                      Published by
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {article.author}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {article.date}
                      {article.audience ? ` · ${article.audience}` : ""}
                    </p>
                  </div>
                </div>
              </WavyCard>
            </div>

            {/* Prev / Next story */}
            {(prevArticle || nextArticle) && (
              <nav
                className={`mt-10 grid grid-cols-1 gap-4 ${
                  prevArticle && nextArticle ? "sm:grid-cols-2" : ""
                }`}
              >
                {prevArticle && (
                  <Link
                    href={`/blog/${encodeURIComponent(prevArticle.id || prevArticle.slug)}`}
                    className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 hover:border-sky-300 dark:hover:border-sky-700 hover:shadow-md transition-all"
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <ChevronLeft size={12} /> Previous story
                    </span>
                    <span className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-2 group-hover:text-sky-500 transition-colors">
                      {prevArticle.title}
                    </span>
                  </Link>
                )}

                {nextArticle && (
                  <Link
                    href={`/blog/${encodeURIComponent(nextArticle.id || nextArticle.slug)}`}
                    className={`group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 hover:border-sky-300 dark:hover:border-sky-700 hover:shadow-md transition-all ${
                      prevArticle ? "text-right" : ""
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Next story <ChevronRight size={12} />
                    </span>
                    <span className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-2 group-hover:text-sky-500 transition-colors">
                      {nextArticle.title}
                    </span>
                  </Link>
                )}
              </nav>
            )}

            <ParentInteractions articleTitle={article.title} />
        </article>

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <section className="mt-20 pt-12 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-xs font-bold tracking-widest text-sky-400 uppercase">
                  Continue Reading
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  More Classroom Stories
                </h2>
              </div>
              <Link
                href="/blog"
                className="text-xs font-bold text-sky-500 hover:text-sky-600 flex items-center gap-1 group"
              >
                <span>View all</span>
                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>



            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/blog/${encodeURIComponent(rel.id || rel.slug)}`}
                  className="group flex focus:outline-none"
                >
                  <WavyCard className="w-full !p-4 group-hover:translate-y-[-4px] transition-transform flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shadow-inner">
                        {rel.image ? (
                          <SafeImage
                            src={rel.image}
                            alt={rel.title}
                            fill
                            unoptimized
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <MediaPlaceholder label="Little Heroes" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold">
                        <span className="text-sky-400">{rel.date}</span>
                        {rel.readTime && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-400">{rel.readTime}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-sky-500 transition-colors">
                        {rel.title}
                      </h3>
                    </div>
                    <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-sky-500">
                      <span>Read story</span>
                      <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </WavyCard>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* CTA Banner */}
        <div className="mt-20 rounded-3xl bg-sky-400 text-white p-8 sm:p-10 text-center shadow-lg relative overflow-hidden">
          <div className="max-w-xl mx-auto space-y-4 relative z-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Looking for a Loving Childcare Environment?
            </h2>
            <p className="text-sky-100 text-sm sm:text-base leading-relaxed">
              Schedule a personalized tour of our Kazanchis facility to meet our
              educators and see our classrooms firsthand.
            </p>
            <div className="pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-white hover:bg-slate-50 text-sky-500 font-bold text-sm shadow-md transition-transform active:scale-95"
              >
                Book A School Visit
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
