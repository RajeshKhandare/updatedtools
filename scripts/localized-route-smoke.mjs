import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';

const LOCAL_EXPORT = process.env.SMOKE_LOCAL_EXPORT === '1';
const BASE_URL = (
  process.env.SMOKE_BASE_URL ||
  'https://toolployee.com'
).replace(/\/$/, '');

const LOCALES = [
  'en', 'pt', 'es', 'de', 'fr', 'it',
  'ja', 'ko', 'zh', 'ru', 'ar', 'hi',
];

// English is the default site locale and intentionally uses /tools/*. Other locales use /<locale>/tools/*.

const registrySource = fs.readFileSync('data/toolsRegistry.ts', 'utf8');
const TOOL_SLUGS = [...registrySource.matchAll(/slug:\s*'([^']+)'[\s\S]*?category:\s*'([^']+)'/g)]
  .filter(([, , category]) => category !== 'Festival')
  .map(([, slug]) => slug);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function check(url, locale) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      let html;
      if (LOCAL_EXPORT) {
        const routePath = new URL(url).pathname.replace(/^\/+|\/+$/g, '');
        const htmlPath = path.join(process.cwd(), 'out', routePath, 'index.html');
        assert(fs.existsSync(htmlPath), `${url}: static export file is missing (${htmlPath})`);
        html = fs.readFileSync(htmlPath, 'utf8');
      } else {
        const response = await fetch(url, {
          redirect: 'follow',
          signal: AbortSignal.timeout(20000),
          headers: { 'user-agent': 'Toolployee-localized-route-smoke/1.0' },
        });
        html = await response.text();
        assert(response.ok, `${url}: HTTP ${response.status}`);
      }
      assert(html.length > 1000, `${url}: unexpectedly small HTML response`);
      assert(!/Application error|Unhandled Runtime Error|Tool not found/i.test(html),
        `${url}: application/tool error marker found`);

      const lang = html.match(/<html[^>]*\blang=["']([^"']+)["']/i)?.[1]?.toLowerCase();
      assert(lang, url + ': html lang is missing');
      assert(lang === locale || lang.startsWith(locale + '-'),
        `${url}: html lang is ${lang}, expected ${locale}`);

      const dir = html.match(/<html[^>]*\bdir=["']([^"']+)["']/i)?.[1]?.toLowerCase();
      if (locale === 'ar') {
        assert(dir === 'rtl', url + ': Arabic page is not RTL');
      } else if (locale !== 'en') {
        assert(dir === 'ltr', url + ': localized page is not LTR');
      } else if (dir) {
        assert(dir === 'ltr', url + ': English page has unexpected dir=' + dir);
      }

      // Check indexable SEO output, not only HTTP reachability.
      const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
        ?.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
      assert(title && title.length >= 8, url + ': missing or too-short <title>');

      const tags = [...html.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map(([tag]) => tag);
      const attribute = (tag, name) => {
        const item = tag.match(/\b[a-z-]+\s*=\s*(?:"[^"]*"|'[^']*')/gi)
          ?.find((candidate) => candidate.match(/^([a-z-]+)/i)?.[1]?.toLowerCase() === name.toLowerCase());
        return item?.match(/=\s*(?:"([^"]*)"|'([^']*)')/)?.slice(1).find(Boolean);
      };
      const descriptionTag = tags.find((tag) =>
        tag.startsWith('<meta') && (attribute(tag, 'name') || '').toLowerCase() === 'description');
      const description = descriptionTag ? attribute(descriptionTag, 'content') : '';
      // Require useful search snippets, while allowing compact CJK phrasing.
      const minDescriptionLength = ['ja', 'ko', 'zh'].includes(locale) ? 20 : 80;
      assert(description && description.trim().length >= minDescriptionLength && description.trim().length <= 330,
        url + ': missing, too-short, or too-long meta description (' + (description?.trim().length || 0) + ' chars; minimum ' + minDescriptionLength + ')');

      const canonicalTag = tags.find((tag) =>
        tag.startsWith('<link') && (attribute(tag, 'rel') || '').toLowerCase() === 'canonical');
      const canonicalHref = canonicalTag ? attribute(canonicalTag, 'href') : '';
      assert(canonicalHref, url + ': canonical link is missing');
      const canonicalUrl = new URL(canonicalHref, BASE_URL);
      const expectedOrigin = new URL(BASE_URL).origin;
      assert(canonicalUrl.origin === expectedOrigin,
        url + ': canonical host points to ' + canonicalUrl.origin + ', expected ' + expectedOrigin);
      assert(canonicalUrl.pathname.replace(/\/$/, '') === new URL(url).pathname.replace(/\/$/, ''),
        url + ': canonical path points to ' + canonicalUrl.pathname);

      const hreflangTags = tags.filter((tag) =>
        tag.startsWith('<link') && attribute(tag, 'hreflang'));
      const expectedHreflangs = {
        en: 'en', pt: 'pt-BR', es: 'es', de: 'de', fr: 'fr', it: 'it',
        ja: 'ja', ko: 'ko', zh: 'zh-CN', ru: 'ru', ar: 'ar', hi: 'hi',
      };
      const alternates = new Map();
      for (const tag of hreflangTags) {
        const hreflang = attribute(tag, 'hreflang');
        const href = attribute(tag, 'href');
        if (hreflang && href) alternates.set(hreflang.toLowerCase(), new URL(href, BASE_URL));
      }
      const slug = new URL(url).pathname.split('/').filter(Boolean).at(-1);
      for (const code of LOCALES) {
        const language = expectedHreflangs[code];
        const alternate = alternates.get(language.toLowerCase());
        assert(alternate, url + ': missing hreflang alternate ' + language);
        assert(alternate.origin === expectedOrigin,
          url + ': hreflang ' + language + ' points to ' + alternate.origin);
        const expectedPath = code === 'en' ? `/tools/${slug}/` : `/${code}/tools/${slug}/`;
        assert(alternate.pathname.replace(/\/$/, '') === expectedPath.replace(/\/$/, ''),
          url + ': hreflang ' + language + ' points to ' + alternate.pathname +
          ', expected ' + expectedPath);
      }

      const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
        ?.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
      assert(h1 && h1.length >= 3, url + ': visible H1 is missing or too short');

      const jsonLdBlocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
      assert(jsonLdBlocks.length >= 3, url + ': expected breadcrumb, WebApplication, and FAQ JSON-LD blocks');
      assert(jsonLdBlocks.some(([, json]) => json.includes('FAQPage')),
        url + ': FAQPage structured data is missing');

      return;
    } catch (error) {
      if (LOCAL_EXPORT || attempt === 3) throw error;
      await sleep(500 * attempt);
    }
  }
}

async function main() {
  const expected = LOCALES.length * TOOL_SLUGS.length;
  assert(TOOL_SLUGS.length === 112, `Expected 112 localized tools, found ${TOOL_SLUGS.length}`);

  console.log(`Checking ${expected} localized tool routes (${LOCALES.length} locales × ${TOOL_SLUGS.length} tools) on ${LOCAL_EXPORT ? 'the generated static export (out/)' : BASE_URL}`);

  const failures = [];
  let cursor = 0;
  const concurrency = 12;

  async function worker() {
    while (true) {
      const index = cursor++;
      if (index >= expected) return;
      if (index % 100 === 0) console.log(`Route smoke progress: ${index + 1}/${expected}`);

      const locale = LOCALES[Math.floor(index / TOOL_SLUGS.length)];
      const slug = TOOL_SLUGS[index % TOOL_SLUGS.length];
      const path = locale === 'en' ? `/tools/${slug}` : `/${locale}/tools/${slug}`;
      const url = `${BASE_URL}${path}`;

      try {
        await check(url, locale);
      } catch (error) {
        failures.push({ locale, slug, url, error: String(error?.message || error) });
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));

  const passed = expected - failures.length;
  console.log(JSON.stringify({
    baseUrl: LOCAL_EXPORT ? 'out/' : BASE_URL,
    mode: LOCAL_EXPORT ? 'static-export' : 'http',
    locales: LOCALES.length,
    tools: TOOL_SLUGS.length,
    tested: expected,
    passed,
    failed: failures.length,
    failures,
  }, null, 2));

  if (failures.length) process.exit(1);
  console.log(`GREEN: all ${expected} localized tool routes have valid generated HTML and SEO output.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
