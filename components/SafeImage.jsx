"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

const DEFAULT_FALLBACK = "/images/gallery/g-01.jpg";

/**
 * next/image with a graceful fallback: if the remote source fails
 * (common with newsletter uploads), swap in a local Little Heroes photo
 * instead of leaving a blank card.
 *
 * The ref check matters: a remote <img> can fail before React hydrates,
 * in which case onError never fires. Checking `complete && naturalWidth === 0`
 * on mount catches those already-broken images.
 */
export default function SafeImage({
  src,
  fallback = DEFAULT_FALLBACK,
  alt = "",
  ...props
}) {
  const [current, setCurrent] = useState(src || fallback);
  const ref = useRef(null);

  useEffect(() => {
    setCurrent(src || fallback);
  }, [src, fallback]);

  useEffect(() => {
    const img = ref.current;
    if (!img) return;

    const check = () => {
      if (img.complete && img.naturalWidth === 0 && current !== fallback) {
        setCurrent(fallback);
      }
    };

    check();
    img.addEventListener("error", check);
    return () => img.removeEventListener("error", check);
  }, [current, fallback]);

  return (
    <Image
      {...props}
      ref={ref}
      src={current}
      alt={alt}
      onError={() => {
        if (current !== fallback) setCurrent(fallback);
      }}
    />
  );
}
