import { NextRequest, NextResponse } from "next/server";

interface OGData {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  url: string;
}

// Simple in-memory cache for OG data
const ogCache = new Map<string, { data: OGData; timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "URL parameter is required" }, { status: 400 });
  }

  // Validate URL
  try {
    new URL(url);
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  // Check cache
  const cached = ogCache.get(url);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return NextResponse.json(cached.data);
  }

  try {
    // Fetch the page
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; Moqup/1.0; +https://moqup.com)",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const html = await response.text();

    // Parse OG tags
    const ogData = parseOGTags(html, url);

    // Cache the result
    ogCache.set(url, { data: ogData, timestamp: Date.now() });

    // Clean old cache entries periodically
    if (ogCache.size > 1000) {
      const now = Date.now();
      for (const [key, value] of ogCache.entries()) {
        if (now - value.timestamp > CACHE_TTL) {
          ogCache.delete(key);
        }
      }
    }

    return NextResponse.json(ogData);
  } catch (error) {
    console.error("Error fetching OG data:", error);

    // Return basic fallback data
    const fallback: OGData = {
      url,
      title: new URL(url).hostname,
    };

    return NextResponse.json(fallback);
  }
}

function parseOGTags(html: string, url: string): OGData {
  const ogData: OGData = { url };

  // Extract OG tags
  const ogTitle = extractMetaContent(html, "og:title");
  const ogDescription = extractMetaContent(html, "og:description");
  const ogImage = extractMetaContent(html, "og:image");
  const ogSiteName = extractMetaContent(html, "og:site_name");

  // Fallback to standard meta tags
  const title = ogTitle || extractMetaContent(html, "title") || extractTitleTag(html);
  const description = ogDescription || extractMetaContent(html, "description");

  // Fallback to Twitter cards
  const twitterImage = extractMetaContent(html, "twitter:image");
  const twitterTitle = extractMetaContent(html, "twitter:title");

  ogData.title = title || twitterTitle || new URL(url).hostname;
  ogData.description = description;
  ogData.image = ogImage || twitterImage;
  ogData.siteName = ogSiteName || new URL(url).hostname;

  // Make image URL absolute if relative
  if (ogData.image && !ogData.image.startsWith("http")) {
    const baseUrl = new URL(url);
    if (ogData.image.startsWith("/")) {
      ogData.image = `${baseUrl.origin}${ogData.image}`;
    } else {
      ogData.image = `${baseUrl.origin}/${ogData.image}`;
    }
  }

  return ogData;
}

function extractMetaContent(html: string, property: string): string | undefined {
  // Try property attribute (OG tags)
  const propertyMatch = html.match(
    new RegExp(`<meta[^>]+property=["']${escapeRegex(property)}["'][^>]+content=["']([^"']+)["']`, "i")
  );
  if (propertyMatch) return propertyMatch[1];

  // Try content before property
  const propertyMatch2 = html.match(
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${escapeRegex(property)}["']`, "i")
  );
  if (propertyMatch2) return propertyMatch2[1];

  // Try name attribute (standard meta tags)
  const nameMatch = html.match(
    new RegExp(`<meta[^>]+name=["']${escapeRegex(property)}["'][^>]+content=["']([^"']+)["']`, "i")
  );
  if (nameMatch) return nameMatch[1];

  // Try content before name
  const nameMatch2 = html.match(
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${escapeRegex(property)}["']`, "i")
  );
  if (nameMatch2) return nameMatch2[1];

  return undefined;
}

function extractTitleTag(html: string): string | undefined {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return titleMatch ? titleMatch[1].trim() : undefined;
}

function escapeRegex(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
