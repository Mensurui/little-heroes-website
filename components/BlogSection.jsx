"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { siteData } from "@/data/siteData";
import WavyCard from "@/components/ui/WavyCard";
import { fetchPublishedNewsletters } from "@/services/blogService";
import {
  ArrowRight,
  Search,
  X,
  Clock,
  CalendarDays,
  Camera,
} from "lucide-react";

function getArticleDateInfo(article) {
  if (!article) return null;
  const raw = article.rawDate || article.date;
  if (!raw) return null;

  let d;
  if (typeof raw === "string") {
    d = new Date(raw.replace(" ", "T"));
    if (isNaN(d.getTime())) {
      d = new Date(raw);
    }
  } else {
    d = new Date(raw);
  }

  if (isNaN(d.getTime())) return null;

  const year = d.getFullYear();
  const monthIndex = d.getMonth();
  const monthName = d.toLocaleString("en-US", { month: "long" });
  const shortMonth = d.toLocaleString("en-US", { month: "short" });
  const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  const label = `${monthName} ${year}`;

  return { year, monthIndex, monthName, shortMonth, key, label };
}

function PostThumbnail({ src, alt, className = "" }) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes="(max-width: 640px) 100vw, 25vw"
        className={`object-cover transition-transform duration-500 group-hover:scale-105 ${className}`}
      />
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-sky-50 via-white to-sky-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 text-sky-300 dark:text-slate-600">
      <Camera size={26} />
      <span className="text-[10px] font-semibold uppercase tracking-widest">
        Little Heroes
      </span>
    </div>
  );
}

export default function BlogSection({ initialArticles = [] }) {
  const { blog, brand } = siteData;

  const hasInitial = Array.isArray(initialArticles) && initialArticles.length > 0;
  const [articles, setArticles] = useState(hasInitial ? initialArticles : []);
  const [loading, setLoading] = useState(!hasInitial);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArchive, setSelectedArchive] = useState(null);

  // Dynamic Archive Timeline calculation (grouped by year & month)
  const archiveTimeline = useMemo(() => {
    const monthMap = new Map();

    articles.forEach((art) => {
      const info = getArticleDateInfo(art);
      if (!info) return;

      if (!monthMap.has(info.key)) {
        monthMap.set(info.key, {
          ...info,
          count: 0,
        });
      }
      monthMap.get(info.key).count += 1;
    });

    const sortedMonths = Array.from(monthMap.values()).sort((a, b) =>
      b.key.localeCompare(a.key)
    );

    const yearGroups = {};
    sortedMonths.forEach((item) => {
      if (!yearGroups[item.year]) {
        yearGroups[item.year] = [];
      }
      yearGroups[item.year].push(item);
    });

    return {
      months: sortedMonths,
      yearGroups: Object.entries(yearGroups).sort(([yA], [yB]) => Number(yB) - Number(yA)),
      total: articles.length,
    };
  }, [articles]);

  const filteredArticles = articles.filter((a) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (a.title && a.title.toLowerCase().includes(q)) ||
      (a.excerpt && a.excerpt.toLowerCase().includes(q)) ||
      (a.author && a.author.toLowerCase().includes(q));

    const matchesArchive =
      !selectedArchive ||
      (() => {
        const info = getArticleDateInfo(a);
        return info && info.key === selectedArchive.key;
      })();

    return matchesQuery && matchesArchive;
  });

  useEffect(() => {
    let isMounted = true;

    async function loadNewsletters() {
      try {
        const result = await fetchPublishedNewsletters();

        if (!isMounted) return;

        if (result.success && Array.isArray(result.items)) {
          setArticles(result.items);
          setLoadError(false);
        } else if (!hasInitial) {
          setLoadError(true);
        }
      } catch (err) {
        if (!isMounted) return;
        if (!hasInitial) setLoadError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadNewsletters();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setLoadError(false);
    setReloadKey((key) => key + 1);
  };

  return (
    <section
      id="blog"
      className="pt-6 pb-16 lg:pt-8 lg:pb-24 bg-white dark:bg-[#0B1120] transition-colors duration-300 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        {/* Section Header: Our Latest Media / Bulletins */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-2 sm:space-y-3">
          <div className="inline-flex items-center justify-center gap-2">
            <span className="text-xs sm:text-sm font-bold tracking-widest text-sky-400 uppercase">
              {blog.subtitle}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {blog.title}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
            Weekly classroom journals, learning highlights, and announcements directly from the Little Heroes team.
          </p>
        </div>

        {/* Search Bar & Horizon Timeline Ribbon */}
        <div className="max-w-4xl mx-auto mb-10 space-y-4 sm:space-y-5">
          <div className="relative max-w-md mx-auto">
            <Search
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search updates, crafts, activities..."
              className="w-full pl-11 pr-10 py-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:focus:ring-sky-950 transition-all shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Interactive Horizon Memory Timeline Strip (Mobile-Optimized) */}
          {archiveTimeline.months.length > 0 && (
            <div className="relative pt-1 sm:pt-2">
              {/* Left/Right Gradient fade masks for smooth touch scrolling on mobile */}
              <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white dark:from-[#0B1120] to-transparent z-10 sm:hidden" />
              <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-[#0B1120] to-transparent z-10 sm:hidden" />

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth px-3 sm:px-0 sm:justify-center py-1">
                {/* All Dates Pill */}
                <button
                  type="button"
                  onClick={() => setSelectedArchive(null)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-all border ${
                    !selectedArchive
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm"
                      : "bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-800 hover:border-sky-300"
                  }`}
                >
                  <span>All Dates</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      !selectedArchive
                        ? "bg-white/20 text-white dark:bg-slate-800 dark:text-slate-200"
                        : "bg-slate-200/70 dark:bg-slate-800 text-slate-500"
                    }`}
                  >
                    {archiveTimeline.total}
                  </span>
                </button>

                {/* Subtle Divider */}
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 flex-shrink-0 mx-0.5" />

                {/* Individual Month Timeline Pills */}
                {archiveTimeline.months.map((m) => {
                  const isSelected = selectedArchive?.key === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setSelectedArchive(isSelected ? null : m)}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-all border ${
                        isSelected
                          ? "bg-sky-400 text-white border-sky-400 shadow-md shadow-sky-200/50 dark:shadow-none scale-105"
                          : "bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-800 hover:border-sky-300 hover:text-sky-500"
                      }`}
                    >
                      <span>
                        {m.shortMonth} {m.year}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                          isSelected
                            ? "bg-white/30 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {m.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Filter Indicators & Reset Action */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <span>
              Showing <strong className="text-slate-700 dark:text-slate-200">{filteredArticles.length}</strong> updates
            </span>
            {selectedArchive && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 font-semibold border border-sky-200/50 dark:border-sky-800/50">
                {selectedArchive.label}
                <button
                  onClick={() => setSelectedArchive(null)}
                  className="hover:text-rose-500"
                >
                  <X size={11} />
                </button>
              </span>
            )}
            {(selectedArchive || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedArchive(null);
                  setSearchQuery("");
                }}
                className="text-sky-500 hover:underline font-semibold ml-1"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Loading Skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <WavyCard key={`skeleton-${n}`} className="h-full !p-4 animate-pulse">
                <div className="space-y-4">
                  <div className="relative aspect-[4/3] rounded-2xl bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded-full" />
                  <div className="space-y-2">
                    <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-11/12 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                </div>
              </WavyCard>
            ))}
          </div>
        ) : loadError ? (
          /* API error state — never fall back to invented articles */
          <div className="text-center py-16 px-6 max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-400 flex items-center justify-center mx-auto">
              <CalendarDays size={24} />
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              We couldn&apos;t load the updates
            </h4>
            <p className="text-xs sm:text-sm text-slate-500">
              The school&apos;s news feed is temporarily unavailable. Please try again in a moment.
            </p>
            <button
              onClick={handleRetry}
              className="px-5 py-2 rounded-full bg-sky-400 text-white text-xs font-bold hover:bg-sky-500 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-16 px-6 max-w-md mx-auto space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-slate-800 text-sky-400 flex items-center justify-center mx-auto">
              <Camera size={24} />
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              No published updates yet
            </h4>
            <p className="text-xs sm:text-sm text-slate-500">
              Classroom stories will appear here as soon as the team publishes them.
            </p>
          </div>
        ) : filteredArticles.length === 0 ? (
          /* Empty Filter State */
          <div className="text-center py-16 px-6 max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-slate-800 text-sky-400 flex items-center justify-center mx-auto">
              <Search size={24} />
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              No matching updates found
            </h4>
            <p className="text-xs sm:text-sm text-slate-500">
              Try adjusting your search terms or clearing the date filter to view all classroom posts.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedArchive(null);
              }}
              className="px-5 py-2 rounded-full bg-sky-400 text-white text-xs font-bold hover:bg-sky-500 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          /* Article Cards Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredArticles.map((article, idx) => {
              const articleHref = `/blog/${encodeURIComponent(article.id || article.name || "1")}`;
              return (
                <motion.div
                  key={article.id || `art-${idx}`}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: (idx % 4) * 0.08 }}
                  className="flex"
                >
                  <Link
                    href={articleHref}
                    className="w-full flex group focus:outline-none"
                  >
                    <WavyCard className="w-full h-full group-hover:translate-y-[-6px] transition-transform duration-300 !p-4 flex flex-col justify-between">
                      <div className="space-y-3.5">
                        {/* Article Thumbnail */}
                        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 shadow-inner">
                          <PostThumbnail src={article.image} alt={article.title} />
                        </div>

                        {/* Top Metadata: Audience & Read Time */}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border truncate max-w-[150px] bg-sky-50 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300 border-sky-200/60 dark:border-sky-800">
                            {article.audience || "Update"}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 flex-shrink-0">
                            <Clock size={11} className="text-amber-400" />
                            {article.readTime || "1 min read"}
                          </span>
                        </div>

                        {/* Title */}
                        <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-sky-500 transition-colors">
                          {article.title}
                        </h4>

                        {/* Excerpt */}
                        <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed font-normal line-clamp-3">
                          {article.excerpt}
                        </p>
                      </div>

                      {/* Card Footer: Date & Read Link */}
                      <div className="pt-3.5 mt-auto border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold">
                        <span className="text-[11px] text-slate-400 font-normal">
                          {article.date}
                        </span>
                        <div className="text-sky-500 group-hover:text-sky-600 flex items-center gap-1">
                          <span>Read Story</span>
                          <ArrowRight
                            size={13}
                            className="transition-transform duration-300 group-hover:translate-x-1"
                          />
                        </div>
                      </div>
                    </WavyCard>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Bottom Sky-Blue Social Banner */}
        <div className="relative mt-16 sm:mt-20 rounded-3xl bg-sky-400 p-8 sm:p-10 lg:p-12 text-white shadow-xl shadow-sky-200/50 dark:shadow-none overflow-hidden">
          {/* Subtle Organic Background Patterns */}
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-sky-300/30 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="space-y-3 text-center lg:text-left max-w-2xl">
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
                {blog.bannerTitle}
              </h3>
              <p className="text-sky-100 text-sm sm:text-base leading-relaxed">
                {blog.bannerSubtitle}
              </p>
            </div>

            {/* Social Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 flex-shrink-0">
              <a
                href={brand.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="px-8 py-3.5 rounded-full bg-white hover:bg-slate-50 text-rose-500 font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-95"
              >
                Instagram
              </a>
              <a
                href={brand.socials.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="px-8 py-3.5 rounded-full bg-slate-900 hover:bg-black text-white font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-95"
              >
                TikTok
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
