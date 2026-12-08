"use client";

import React, { useState } from "react";
import { Share2, Check } from "lucide-react";

export default function ParentInteractions({ articleTitle }) {
  const [copied, setCopied] = useState(false);

  const getUrl = () =>
    typeof window !== "undefined" ? window.location.href : "";

  const handleCopyLink = () => {
    const url = getUrl();
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const shareToWhatsApp = () => {
    const text = encodeURIComponent(
      `Check out this week's classroom story from Little Heroes Daycare: "${articleTitle}"\n${getUrl()}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
  };

  const shareToTelegram = () => {
    const text = encodeURIComponent(
      `Check out this week's classroom story from Little Heroes Daycare: "${articleTitle}"`
    );
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(getUrl())}&text=${text}`,
      "_blank"
    );
  };

  return (
    <div className="mt-14 pt-10 border-t border-slate-100 dark:border-slate-800">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-sky-50/50 dark:bg-slate-900/40 border border-sky-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-100 dark:bg-sky-900/50 flex items-center justify-center text-sky-600 dark:text-sky-300 flex-shrink-0">
            <Share2 size={18} />
          </div>
          <div>
            <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Share With Family
            </h5>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Share this week's learning moments with grandparents & family
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={shareToTelegram}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#229ED9]/10 text-[#229ED9] hover:bg-[#229ED9] hover:text-white transition-colors border border-[#229ED9]/20"
            title="Share with family on Telegram"
          >
            Telegram
          </button>

          <button
            onClick={shareToWhatsApp}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white transition-colors border border-[#25D366]/20"
            title="Share with family on WhatsApp"
          >
            WhatsApp
          </button>

          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
          >
            {copied ? (
              <>
                <Check size={14} className="text-emerald-500" />
                <span className="text-emerald-600 font-bold">Link Copied!</span>
              </>
            ) : (
              <span>Copy Link</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
