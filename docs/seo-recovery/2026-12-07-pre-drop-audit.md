# Toolployee pre-drop SEO recovery audit

Date: 2026-12-07

## Goal
Recover the site's pre-26 October 2026 search visibility behavior without discarding useful tool functionality, festival pages, localization work, or later SEO fixes.

## Safety
- This branch is an isolated recovery/staging branch.
- No production branch, live deployment, DNS, or Cloudflare configuration was changed.
- Do not reset or force-push the production branch.
- Do not revert PRs #23-#25 as a batch.

## Timeline under investigation
- 2026-10-23 to 2026-10-24: SEO content expansion and localized SEO changes in PRs #23-#29.
- 2026-10-26: the supplied Search Console screenshot shows a sharp impressions decline.
- 2026-11-09: PR #34 includes fixes for trailing-slash consistency in sitemap/canonical URLs and localized content duplication.

## Confirmed code-level findings
1. The app's Next.js configuration uses `trailingSlash: true`.
2. In the pre-PR #34 version, localized canonical URL generation used `localizedToolPath()`, while the sitemap URL generation was not consistently normalized to the trailing-slash convention.
3. PR #34 changed sitemap URL normalization and canonical/hreflang consistency. Preserve this fix; do not roll it back.
4. PR #34 also addressed duplicated localized SEO content rendering. Preserve this fix.
5. The localized SEO content changed materially between the pre-expansion baseline and current branch. Examples inspected include Portuguese Merge PDF, Spanish Python Compiler, Hindi Timetable Maker, and Japanese Java Compiler. The later content is not uniformly worse: some pages gained more specific copy and Hindi localization. A blanket data rollback would remove useful content and is not justified.
6. The English and localized tool pages have changed metadata-description handling since the baseline, including description fitting and locale-specific additions. This deserves page-level comparison, not an indiscriminate revert.

## Branch references
- Pre-expansion baseline: `abf91625ed83b24560abb438ce55772a90049824`
- Current cloudflare-test snapshot used to create this staging branch: `15745bac8b8785f6c967741eeae77b485cb90657`
- Baseline branch: `recovery/pre-seo-drop-baseline-2026-12-07`
- Staging branch: `recovery/seo-drop-staging-2026-12-07`

## What is not yet proven
- Whether the 23-24 October commits were deployed to the production domain before the Search Console decline.
- Whether the 26 October decline was caused by those code changes.
- Which exact pages/queries lost impressions. The connected Search Console source currently exposes only the most recent 30-day window, not the October daily/page-level period.
- Whether Google indexing/canonical selection changed on the affected URLs.

## Safe recovery plan
1. Confirm the actual production deployment SHA and deployment timestamps from Cloudflare.
2. Obtain historical Search Console page/query data for 2026-10-20 through 2026-11-05, if available from exports or GSC UI.
3. Crawl a representative set of English and localized URLs and verify HTTP status, canonical, hreflang, robots, sitemap membership, and rendered title/description.
4. Compare baseline and current rendered HTML for high-impression pages, not just source data.
5. Audit localized generated copy for near-duplicates, wrong-language strings, repeated templates, and tool mismatch.
6. Make only evidence-backed changes in this staging branch.
7. Run build, lint/typecheck, route coverage, sitemap, metadata, canonical/hreflang, and smoke tests.
8. Open a non-draft recovery PR only after the tests and before/after crawl show no regressions. Deploy only after review.

## Current decision
No production rollback is recommended yet. Preserve PR #34 and later fixes. A full rollback of PRs #23-#25 is unsafe because it would remove legitimate improvements and may regress localized content.