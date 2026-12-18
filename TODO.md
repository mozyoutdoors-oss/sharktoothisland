# SharkToothIsland.org: to-do

What is open now. Newest notes at the top of each section. When something is done, move it to Done with the date.
Started 2026-12-14 from the project's existing notes.

## Waiting on Rob
- GSC: inspect the 2 "Crawled - currently not indexed" URLs in Search Console (verify last crawl evidence first; sitemap already has 29 URLs and `Success` in Bing Webmaster Tools).
- Bing Webmaster Tools: connected 2026-12-16 (`sitemap.xml` Success, 29 URLs discovered). Check back in ~48h for backlinks report.
- Microsoft Clarity: confirmed not installed yet (`analytics.js` loads GA4 + Metricool only); separate human privacy/consent & script-weight decision if Rob wants heatmaps.
- IndexNow: optional discovery ping (no indexing guarantee); add only if Rob wants a GitHub Action ping.
- `island-hero.html`: **KEEP** — embedded via `<iframe>` on `field-guide.html` line 477! Do not delete or exclude from deploy (decide separately if standalone `<meta name="robots" content="noindex">` is desired).
- Archived NC Museum fossil-collecting guidance citation: manually verify link health since it supports a legal collecting note.
- 3D prints (2026-12-18): Printables stand (`1957031`) and box (`1957033`) are published with 3 real photos each. MakerWorld drafts (`11174301` stand, `11174373` box) and Thingiverse private drafts (`thing:7451638` stand, `thing:7451637` box) all have 3 real photos each saved and verified; just click Publish (and double-check `thing:7451637` box STLs/description match the Dec 14 wall-ruler update).
- 3D prints: test-print the caliper (check the 1 mm marks, slider fit and zero).
- 3D prints: sign in to Thangs; get past the Cults3D bot check.

## Next up
- Build dedicated prebuilt Tailwind CSS bundles (`/css/tw/river-road-park-launch.css`, `/css/tw/keg-island-nc.css`, `/css/tw/shark-tooth-identification.css`) so the 3 new cluster pages stop borrowing `/css/tw/how-to-visit.css` (missing spacing utilities were patched inline on 2026-12-16, but isolating CSS avoids accidental regressions when rebuilding `how-to-visit.html`).
- Monitor query-level GSC performance across the cluster (`how-to-visit.html`, `river-road-park-launch.html`, `keg-island-nc.html`) before consolidating any pages.
- Off-site backlinks & AI citability (Why Won't AI baseline 2026-12-16: 87/100 overall, 100/100 body copy, 100/100 tech health, 30/100 AI citability, Domain Rating 0.3/100 by Ahrefs): finish 3D print listings with real photos, share Hunt Planner in local NC/Wilmington paddle & fossil communities, and pitch local outfitters/tourism blogs to link the free NOAA Hunt Planner.
- Optional future page (held off for now per Rob): "Guided Tours vs. DIY Kayak Launch" targeting `shark tooth island tours` and outfitter partnerships.
- Caliper: once it prints right, add it to shark-tooth-display.html, PRINT-NOTES, the ZIPs and the listings, then push with Rob's OK.
- "Leave It Better" post (in the Content Ideas doc).
- Hunt planner: could gain the tide-map clip and the Keg Island current.

## Check
- An old Web3Forms key was in the removed project brief: rotate it if still active.

More history: `Sites\HANDOFF-ISLAND-STATIONS.md`, `Sites\marketing\sti\3d-print-listings-2026-12-13.md`, `Sites\marketing\sti\outreach-and-backlinks-2026-12-16.md`, `Sites\marketing\SEO-AEO-PLAYBOOK-AND-AUDIT-TOOL-SPEC.md`.

## Done
- 2026-12-17: Added two real River Road Park photos (`images/river-road-park-launch-parking.jpg` and `images/river-road-park-kayak-beach.jpg`) to `river-road-park-launch.html` (showing paved lot, boardwalk, New Hanover County Park Rules sign, Life Jacket Loaner Program kiosk, and sandy launch shoreline), updated `og:image` & `Article` JSON-LD image array, and noted the loaner PFD kiosk in the facts table.
- 2026-12-16 (Codex re-audit P0/P1/P2 fixes, commit `b959ccd`):
  - **P0 Hunt Planner weather & safety overhaul (`hunt-planner.html`):** Fixed missing/failed Open-Meteo responses defaulting to `0` rain/wind (`null` stays unknown; suppresses affirmative recommendation and shows explicit "Weather forecast unavailable" warning); gave hazardous weather (thunderstorm codes `95/96/99`, heavy rain `>=0.5"`, high wind `>=20 mph`) hard override precedence over favorable tides across both 7-day strip and daily briefing; reframed "GO: Excellent conditions" to "FAVORABLE TIDE WINDOW" separating tide exposure from paddling safety; reconciled weekly vs. daily low-tide selection, switched dates to NC Eastern Time (`America/New_York`), added stale-response request guard, aligned tidal-range copy with Keg Island guidance, and converted `#week-strip` day cards to native `<button type="button" aria-pressed>` controls.
  - **P1 Font-failure resilience & sitewide mobile nav a11y:** Fixed `index.html` line 184 font-failure horizontal overflow at 320px/375px using inline SVGs and wrapping; rolled out `type="button" aria-expanded="false" aria-controls="mobile-menu"` with inline SVG hamburger icons across all 29 HTML templates (`0` legacy mobile menus remaining); made `.meg-chart-scroll` on `megalodon-calculator-v5.html` keyboard-focusable with `<th scope="row">`.
  - **P2 Orphan link, provenance & real favicon:** Linked orphan `shark-tooth-island-name.html` from `what-is-shark-tooth-island.html`, `how-shark-tooth-island-was-made.html`, and `faq.html`; aligned River Road Park parking wording ("Parking is limited; allow extra time on busy weekends.") and labeled ~20-minute upriver tide lag consistently as a local estimate; replaced empty `data:,` favicon with real square `/favicon.svg` + 96×96 `/favicon.png` across all HTML pages.
  - **Deployment verified live by Codex on `7df59ba`:** 29/29 sitemap URLs HTTP 200 matching repo, single-hop `301` redirects on `http://` and `www.`, genuine `404`, `/TODO.md` returns 404.
- 2026-12-16 (Codex red-team review cleanup, commit `7df59ba`):
  - **P0 Keg Island safety & NOAA provenance (`keg-island-nc.html`):** Clarified NOAA `CFR1613` was a 2016 current survey (May 9–June 19, 2016), not an operating meter; linked NOAA station metadata, Orton Point tide predictions, and NC Division of Coastal Management; clarified low tide does not equal slack current and wider tidal ranges can bring stronger currents.
  - **P1 Entity schema (`index.html`):** Removed GitHub repository and individual Printables model URLs from `Organization.sameAs` (kept only verified organization profile `https://www.thingiverse.com/sharktoothislandorg`).
  - **P1 Proven search-intent titles restored:** Restored key query/differentiator terms on `how-to-visit.html` ("How to Get There, Map & Tides"), `hunt-planner.html` ("7-Day Hunt Planner (NOAA Orton Point)"), `megalodon-calculator-v5.html` ("Shark Length & Bite Force"), `field-guide-download.html` ("Map & Logbook"), and `identify.html` ("Free Shark Tooth Identification (Send a Photo)").
  - **P1 Editorial voice & accuracy:** Replaced overconfident/off-voice copy across `shark-tooth-anatomy.html` (plain feature summary matching field-guide tone), `how-to-find-shark-teeth.html`, `shark-tooth-identification.html` (scoped to Southeastern US coast + descriptive species visual `alt` text), `river-road-park-launch.html` (qualified weekend parking claim), and `llms.txt` (separated public records from local estimates).
  - **P1/P2 Accessibility, CSS & icon-font cleanup:** Added `aria-expanded` mobile-menu state, `aria-hidden="true"` on decorative icons, `<th scope="row">` row headers, keyboard-focusable scroll containers (`tabindex="0" role="region"`), and self-contained spacing classes on the 3 new pages; reverted `Material Symbols Outlined` async preload back to synchronous `rel="stylesheet"` across all 18 HTML pages to prevent ligature-text flash and CSP `onload` risk.
- 2026-12-16 (Monitoring & rollback guidance): Pre-session baseline commit is `fa27e20` (with commits `cdc0194`, `539c95b`, `c17b1bf`, `d9be153`, `78141e0`, plus the Codex cleanup commit). Do **not** blanket-revert `fa27e20` on a sitewide click dip (seasonal shifts and bundled changes confound sitewide totals, and restoring `fa27e20` would wipe later fixes). Instead, compare per-page and per-query GSC clicks, impressions, position, CTR, and device split before making narrow, targeted reverts (`git revert <sha>` or single-section edits).
- 2026-12-16 (Round 2, commit `c17b1bf`): Topical cluster, entity schema & Info-Gain build:
  - Added `sameAs` links (GitHub, Thingiverse, Printables) to `Organization` JSON-LD on `index.html` and created curated `/llms.txt`.
  - Added real local `r/Wilmington` / `r/sharkteeth` safety and fossil info-gain to `how-to-visit.html` and `faq.html` (cargo ship wake drawdown, no-wading warning, non-tooth fossils, synced static `FAQPage` JSON-LD).
  - Upgraded striking-distance pages (`field-guide.html`, `shark-tooth-anatomy.html`, `how-to-find-shark-teeth.html`, `can-you-keep-what-you-find.html`) with Answer-First summary boxes and comparison tables.
  - Built 3 new topical-cluster pages (using prebuilt `/css/tw/how-to-visit.css` + self-contained styles, inline MailerLite capture, JSON-LD): `river-road-park-launch.html`, `keg-island-nc.html`, and `shark-tooth-identification.html` (national 7-species chart + megalodon vs. great white key). Wired into `sitemap.xml` (29 URLs), `llms.txt`, `field-guide.html`, `how-to-visit.html`, and `index.html`.
- 2026-12-16: SEO, AI visibility & email capture pass (commits `cdc0194` + `539c95b`):
  - Added inline MailerLite Field Guide signup bars (self-contained CSS, `stiTrack` sign_up events, direct PDF unlock on submit) to `how-to-visit.html`, `hunt-planner.html`, and `megalodon-calculator-v5.html`.
  - Upgraded titles (<60 chars) and meta descriptions (<155 chars) across `index.html`, `how-to-visit.html`, `hunt-planner.html`, `megalodon-calculator-v5.html`, `field-guide.html`, `faq.html`, `identify.html`, `field-guide-download.html`, `what-is-shark-tooth-island.html`, `can-you-keep-what-you-find.html`, and `fossil-vs-shell.html`.
  - Added static crawlable content (Orton Point tide guide on `hunt-planner.html`, 1" to 7" Megalodon size chart + `<h1>` + 3D print / Tooth ID cross-links on `megalodon-calculator-v5.html`, Island Quick Facts on `index.html`, expanded 6-card Continue Exploring on `how-to-visit.html`).
  - Moved `FAQPage` JSON-LD on `faq.html` from client-side JS to static `<head>` HTML (fixing `id="tooth-size"` spacing typo); added `WebApplication` JSON-LD on `hunt-planner.html`, `megalodon-calculator-v5.html`, and `identify.html`; fixed Tooth ID active nav highlight; removed leftover hidden Web3Forms input on `field-guide-download.html`.
  - Switched `Material Symbols Outlined` font link to non-render-blocking `rel="preload"` across 15 HTML pages after Why Won't AI flagged `fonts.googleapis.com` as render-blocking.
  - Added `AGENTS.md` and `TODO.md` to `_config.yml` exclude list and updated `sitemap.xml` `<lastmod>` dates to `2026-12-16`.
  - Baseline recorded: GSC 3-month (462 clicks, 24.2K impr, 1.9% CTR, pos 5.7); Why Won't AI scan 2026-12-16 (87/100 overall, 100/100 body copy & tech health, 97/100 crawl, 93/100 internal links, 82/100 intent, 30/100 AI citability, DR 0.3/100 by Ahrefs; Perplexity already cites site accurately).
