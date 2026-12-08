const FRAPPE_BASE_URL =
  process.env.NEXT_PUBLIC_FRAPPE_URL?.replace(/\/$/, "") || "https://api.assetflow.et";

/** Resolve a CMS file path to an absolute URL. Returns null when there is none. */
export function resolveImageUrl(url) {
  if (!url || typeof url !== "string") return null;
  const cleanUrl = url.trim();
  if (!cleanUrl) return null;
  if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
    return cleanUrl;
  }
  if (cleanUrl.startsWith("/")) {
    return `${FRAPPE_BASE_URL}${cleanUrl}`;
  }
  return `${FRAPPE_BASE_URL}/${cleanUrl}`;
}

/** Use the newsletter cover, or the first image inside the body. Null if neither exists. */
export function extractCoverImage(item) {
  const cover = resolveImageUrl(item?.cover_image);
  if (cover) return cover;

  if (item?.newsletter_body) {
    const match = item.newsletter_body.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match?.[1]) return resolveImageUrl(match[1]);
  }

  return null;
}

export function extractExcerpt(htmlContent, maxLength = 130) {
  if (!htmlContent) return "";
  const text = htmlContent
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "…";
}

export function normalizeBodyHtml(html) {
  if (!html || typeof html !== "string") return "<p>No content provided.</p>";
  let normalized = html;
  normalized = normalized.replace(/src=["']\/files\//gi, `src="${FRAPPE_BASE_URL}/files/`);
  normalized = normalized.replace(/src=["']\/file\//gi, `src="${FRAPPE_BASE_URL}/file/`);
  normalized = normalized.replace(/src=["']\/private\/files\//gi, `src="${FRAPPE_BASE_URL}/private/files/`);
  return normalized;
}

export function extractAllImages(htmlContent) {
  if (!htmlContent || typeof htmlContent !== "string") return [];
  const images = [];
  const regex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = regex.exec(htmlContent)) !== null) {
    const src = match[1];
    const resolved = resolveImageUrl(src);
    if (resolved && !images.some((img) => img.src === resolved)) {
      images.push({
        src: resolved,
        alt: "Little Heroes photo",
      });
    }
  }
  return images;
}

export function calculateReadTime(content) {
  if (!content) return "1 min read";
  const clean = content.replace(/<[^>]*>/g, " ").trim();
  const words = clean.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 160));
  return `${minutes} min read`;
}

/**
 * The CMS stores the publisher as an email/username, not a display name.
 * Do not invent a person from it — show the team instead.
 */
export function formatAuthorName(rawAuthor) {
  if (!rawAuthor || typeof rawAuthor !== "string") return "Little Heroes Team";
  const value = rawAuthor.trim();
  if (!value) return "Little Heroes Team";
  if (value.includes("@") || !/\s/.test(value)) return "Little Heroes Team";
  return value;
}

/** Map the real newsletter_type field to a human label. */
export function formatAudience(type) {
  switch (type) {
    case "Both":
      return "Website & Parent Portal";
    case "Internal":
      return "Parent Portal";
    case "Website":
      return "Public Website";
    default:
      return type || "";
  }
}

export function formatPublicationDate(dateStr) {
  if (!dateStr) return "Latest Update";
  try {
    const date = new Date(dateStr.replace(" ", "T"));
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function deriveTakeaways(title = "", body = "") {
  const text = body
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30 && s.length <= 200)
    .slice(0, 3);

  // Never fabricate a summary. If the newsletter is mostly photos or has no
  // usable sentences, return nothing and let the page lead with the album.
  return sentences;
}

function normalizeNewsletter(item, idx) {
  const type = item.newsletter_type || "";
  return {
    id: item.name || `post-${idx}`,
    name: item.name,
    title: item.newsletter_title || "Untitled update",
    date: formatPublicationDate(item.newsletter_published_at || item.creation),
    rawDate: item.newsletter_published_at || item.creation,
    author: formatAuthorName(item.newsletter_published_by),
    type,
    audience: formatAudience(type),
    readTime: calculateReadTime(item.newsletter_body),
    image: extractCoverImage(item),
    galleryImages: extractAllImages(item.newsletter_body),
    excerpt: extractExcerpt(item.newsletter_body),
    body: normalizeBodyHtml(item.newsletter_body),
    status: item.newsletter_status || "Published",
    isLive: true,
  };
}

export async function fetchPublishedNewsletters(timeoutMs = 8000) {
  const isClient = typeof window !== "undefined";

  if (isClient) {
    try {
      const res = await fetch("/api/newsletters", {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      return { success: false, items: [], error: err.message };
    }
    return { success: false, items: [] };
  }

  const endpoint = `${FRAPPE_BASE_URL}/api/method/little_heroes.api.v1.newsletters.list_public_newsletters`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
      next: { revalidate: 60 },
    });

    clearTimeout(timer);

    if (!res.ok) {
      return { success: false, items: [], error: `HTTP ${res.status}` };
    }

    const json = await res.json();
    const rawItems =
      json?.message?.items ||
      json?.message?.data?.items ||
      (Array.isArray(json?.message?.data) ? json.message.data : []) ||
      [];

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return { success: true, items: [] };
    }

    const enrichedItems = await Promise.all(
      rawItems.map(async (item) => {
        if (!item.name) return item;
        try {
          const detailRes = await fetch(
            `${FRAPPE_BASE_URL}/api/method/little_heroes.api.v1.newsletters.get_public_newsletter?name=${encodeURIComponent(
              item.name
            )}`,
            {
              method: "GET",
              headers: { Accept: "application/json" },
              next: { revalidate: 60 },
            }
          );
          if (detailRes.ok) {
            const detailJson = await detailRes.json();
            const detailData = detailJson?.message?.data || detailJson?.message;
            if (detailData) {
              return { ...item, ...detailData };
            }
          }
        } catch {
        }
        return item;
      })
    );

    return {
      success: true,
      items: enrichedItems.map(normalizeNewsletter),
    };
  } catch (err) {
    clearTimeout(timer);
    return { success: false, items: [], error: err.message };
  }
}

export async function fetchNewsletterByName(nameOrId) {
  if (!nameOrId) {
    return { success: false, article: null, error: "Missing identifier" };
  }

  const endpoint = `${FRAPPE_BASE_URL}/api/method/little_heroes.api.v1.newsletters.get_public_newsletter?name=${encodeURIComponent(
    nameOrId
  )}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      next: { revalidate: 60 },
    });

    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const raw = json?.message?.data || json?.message;
      if (raw && raw.newsletter_title) {
        const coverImage = extractCoverImage(raw);
        let cleanedBody = normalizeBodyHtml(raw.newsletter_body);
        if (coverImage) {
          cleanedBody = cleanedBody.replace(
            /<p>\s*<img[^>]*alt=["']Cover Image["'][^>]*>\s*<\/p>/i,
            ""
          );
        }

        return {
          success: true,
          article: {
            ...normalizeNewsletter(raw, 0),
            keyTakeaways: deriveTakeaways(
              raw.newsletter_title,
              raw.newsletter_body
            ),
            body: cleanedBody,
          },
        };
      }
    }
  } catch (err) {
  }

  return { success: false, article: null, error: "Newsletter not found" };
}
