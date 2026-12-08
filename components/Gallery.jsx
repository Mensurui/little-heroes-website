"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { siteData } from "@/data/siteData";
import { X, ArrowDown, Sparkles } from "lucide-react";

const BATCH_SIZE = 12;

function displayRatio(item) {
  if (!item.width || !item.height) return 1;
  // Clamp extreme panoramas / towers so the masonry stays balanced
  return Math.min(1.55, Math.max(0.7, item.width / item.height));
}

function useColumnCount() {
  const [count, setCount] = useState(2);

  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setCount(w >= 1280 ? 4 : w >= 768 ? 3 : 2);
    };

    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  return count;
}

export default function Gallery({ initialItems = [] }) {
  const { gallery } = siteData;
  const hasInitial = Array.isArray(initialItems) && initialItems.length > 0;
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedImage, setSelectedImage] = useState(null);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const columnCount = useColumnCount();

  const items = hasInitial ? initialItems : gallery.items;

  const counts = useMemo(() => {
    const map = { All: items.length };
    items.forEach((item) => {
      map[item.category] = (map[item.category] || 0) + 1;
    });
    return map;
  }, [items]);

  const filteredItems =
    activeCategory === "All"
      ? items
      : items.filter((item) => item.category === activeCategory);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const remaining = filteredItems.length - visibleItems.length;

  // Balanced Pinterest-style columns: each photo goes to the shortest column
  const columns = useMemo(() => {
    const cols = Array.from({ length: columnCount }, () => ({
      items: [],
      weight: 0,
    }));

    visibleItems.forEach((item) => {
      const target = cols.reduce((shortest, col) =>
        col.weight < shortest.weight ? col : shortest
      );
      target.items.push(item);
      target.weight += 1 / displayRatio(item) + 0.04;
    });

    return cols;
  }, [visibleItems, columnCount]);

  const selectCategory = (cat) => {
    setActiveCategory(cat);
    setVisibleCount(BATCH_SIZE);
  };

  return (
    <section
      id="gallery"
      className="pt-6 pb-16 lg:pt-8 lg:pb-24 bg-white dark:bg-[#0B1120] transition-colors duration-300 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <span className="text-xs sm:text-sm font-bold tracking-widest text-sky-400 uppercase">
            {gallery.subtitle}
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {gallery.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            A little window into our days — play, discovery, culture and celebration.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-12">
          {gallery.categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => selectCategory(cat)}
                className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 border ${
                  isActive
                    ? "bg-sky-400 border-sky-400 text-white shadow-md shadow-sky-100 dark:shadow-none scale-105"
                    : "bg-white dark:bg-slate-900 border-sky-200 dark:border-slate-700 text-sky-600 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-slate-800"
                }`}
              >
                {cat}
                <span
                  className={`text-[10px] font-bold tabular-nums ${
                    isActive ? "text-sky-50/90" : "text-sky-400/70"
                  }`}
                >
                  {counts[cat] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative p-4 sm:p-6 lg:p-8 rounded-3xl bg-white dark:bg-slate-900/60 shadow-sm border border-transparent dark:border-slate-800">
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              d="
                M 3,1
                Q 20,2.2 40,0.8
                T 70,1.8
                T 96,1
                Q 99,1.5 99,5
                Q 97.8,25 99.2,50
                T 98.2,75
                T 99,95
                Q 98.5,99 95,99
                Q 75,98 50,99.2
                T 25,98.2
                T 4,99
                Q 1,98.5 1,95
                Q 2.2,75 0.8,50
                T 1.8,25
                T 1,4
                Q 1.5,1 3,1
                Z
              "
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-[#BAE6FD] dark:stroke-[#1E3A5F]"
            />
          </svg>

          {/* Pinterest-style masonry: natural aspect ratios, mixed heights */}
          <div className="relative z-20 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 items-start">
            {columns.map((column, columnIndex) => (
              <div
                key={columnIndex}
                className="flex flex-col gap-3 sm:gap-4 min-w-0"
              >
                <AnimatePresence initial={false}>
                  {column.items.map((item, idx) => (
                    <motion.figure
                      key={item.id}
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{
                        duration: 0.45,
                        delay: (idx % 4) * 0.05,
                      }}
                      onClick={() => setSelectedImage(item)}
                      className="group relative cursor-pointer"
                    >
                      <div
                        style={{ aspectRatio: displayRatio(item) }}
                        className="relative w-full overflow-hidden rounded-2xl bg-sky-50 dark:bg-slate-800 shadow-sm ring-1 ring-slate-900/5 dark:ring-white/10 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl group-hover:ring-sky-300/60 dark:group-hover:ring-sky-500/40"
                      >
                        <Image
                          src={item.image}
                          alt={item.title || "Little Heroes photo"}
                          fill
                          sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                        />

                        {/* Soft glassy overlay on hover */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                          <span className="block text-white text-xs sm:text-sm font-semibold leading-snug line-clamp-2">
                            {item.title}
                          </span>
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-100 backdrop-blur-sm">
                            <Sparkles size={10} />
                            {item.category}
                          </span>
                        </div>
                      </div>
                    </motion.figure>
                  ))}
                </AnimatePresence>
              </div>
            ))}
          </div>

          {/* Batch controls */}
          <div className="relative z-20 mt-8 flex flex-col items-center gap-3">
            <span className="text-[11px] sm:text-xs font-medium text-slate-400 dark:text-slate-500">
              Showing {visibleItems.length} of {filteredItems.length} moments
            </span>
            {remaining > 0 ? (
              <button
                onClick={() => setVisibleCount((count) => count + BATCH_SIZE)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-sky-400 hover:bg-sky-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-sky-100 dark:shadow-none transition-all active:scale-95"
              >
                <ArrowDown size={15} />
                Load More Photos ({remaining} left)
              </button>
            ) : (
              <button
                onClick={() => setVisibleCount(BATCH_SIZE)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-sky-200 dark:border-slate-700 text-sky-600 dark:text-sky-300 text-xs font-semibold hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors"
              >
                Show Less
              </button>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-3xl w-full bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800"
            >
              <button
                onClick={() => setSelectedImage(null)}
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>

              <div className="relative w-full max-h-[65vh] h-[65vh] rounded-2xl overflow-hidden mb-4 bg-slate-950/90">
                <Image
                  src={selectedImage.image}
                  alt={selectedImage.title || "Selected Photo"}
                  fill
                  sizes="(max-width: 768px) 100vw, 768px"
                  className="object-contain"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xl font-bold text-slate-900 dark:text-white">
                    {selectedImage.title}
                  </h4>
                  <span className="text-xs font-semibold text-sky-500 uppercase tracking-wider">
                    {selectedImage.category}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
