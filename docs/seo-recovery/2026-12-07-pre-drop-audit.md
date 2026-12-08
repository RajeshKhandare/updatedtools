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

## New deployment evidence (verified from GitHub checks)

1. PRs #23, #24, and #25 were merged into `cloudflare-test` on 2026-10-24 at approximately 09:21 UTC. PRs #26-#29 were also merged on 2026-10-24, between 09:56 and 11:36 UTC.
2. Commit `db71f99acc8f92bff25a2cf84e77b39e7818eb8b` has a successful Cloudflare check named `Workers Builds: updatedtools`, started/completed at 2026-10-24 12:00:44 UTC. Its check details URL is under the Cloudflare `production/builds` path.
3. The repository's `Build Check` workflow for that same SHA completed successfully at 2026-10-24 12:03:29 UTC. The workflow source explicitly polls `https://toolployee.com/api/build-version` and only passes after the live production endpoint reports the exact expected `cloudflare-test` commit SHA. This is strong evidence that production was serving `db71f99acc8f92bff25a2cf84e77b39e7818eb8b` at that verification time.
4. This SHA is after the merges of PRs #23-#29 and includes those changes in its ancestry. Therefore, the October 26 impressions decline occurred after the SEO expansion had reached production; the timing hypothesis is now stronger, but causation is still not established.
5. A later Cloudflare check for `6711cb9dabb56e294a640c639718016aa64003ee` is also under the `production/builds` path on 2026-11-09 09:23:56 UTC. This corresponds to the PR #34 merge and establishes a later production build. PR #34's fixes should remain preserved.
6. The generated-content commit `07c534aefcbdcef98a6db0dbe98217b12b4406b5` has a Cloudflare check dated 2026-11-04, but its details URL is under a PR preview path (`production/previews/fix-seo-canonical-sitemap-trailing-slash`), not the production build path. Do not mistake that preview check for proof of a production deployment.

### Deployment conclusion
- **Verified production SHA at the October 24 verification point:** `db71f99acc8f92bff25a2cf84e77b39e7818eb8b`.
- **Verified later production build:** `6711cb9dabb56e294a640c639718016aa64003ee` on November 9.
- **Not yet verified:** whether any manual Cloudflare deployment or non-GitHub production change occurred between these recorded checks; and the exact currently-live SHA as of 2026-12-07. The Cloudflare dashboard's full deployment history or a live `/api/build-version` response is still needed to close that gap.
