# SharkToothIsland.org: to-do

What is open now. Newest notes at the top of each section. When something is done, move it to Done with the date.
Started 2026-12-14 from the project's existing notes.

## Waiting on Rob
- GSC: re-submit `https://sharktoothisland.org/sitemap.xml` under Indexing -> Sitemaps (now 29 URLs including River Road Park Launch, Keg Island, and Shark Tooth Identification Hub) and inspect the 2 "Crawled - currently not indexed" pages.
- Bing Webmaster Tools: connected 2026-12-16 (`sitemap.xml` Success, 29 URLs discovered). Check back in ~48h for backlinks report.
- Microsoft Clarity: confirmed not installed yet (`analytics.js` loads GA4 + Metricool only); optional lazy add next.
- IndexNow: add key file + GitHub Action to auto-ping Bing/ChatGPT Search on push.
- Orphan-page & internal-link graph audit across all 29 pages (plus check if `island-hero.html` should be excluded/noindex).
- GitHub Pages: confirm "Enforce HTTPS" is on so `http://` and `www.` redirect cleanly to `https://sharktoothisland.org/`.
- 3D prints: publish the Thingiverse box after the 24-hour wait (Terms box, then Publish); the box draft lives only in its open Chrome tab.
- 3D prints: add 3 or more real print photos to both MakerWorld drafts, then Publish. Add photos to Printables too.
- 3D prints: test-print the caliper (check the 1 mm marks, slider fit and zero).
- 3D prints: sign in to Thangs; get past the Cults3D bot check.

## Next up
- Off-site backlinks & AI citability (Why Won't AI baseline 2026-12-16: 87/100 overall, 100/100 body copy, 100/100 tech health, 30/100 AI citability, Domain Rating 0.3/100 by Ahrefs): finish 3D print listings with real photos, share Hunt Planner in local NC/Wilmington paddle & fossil communities, and pitch local outfitters/tourism blogs to link the free NOAA Hunt Planner.
- Optional future page (held off for now per Rob): "Guided Tours vs. DIY Kayak Launch" targeting `shark tooth island tours` and outfitter partnerships.
- Caliper: once it prints right, add it to shark-tooth-display.html, PRINT-NOTES, the ZIPs and the listings, then push with Rob's OK.
- "Leave It Better" post (in the Content Ideas doc).
- Hunt planner: could gain the tide-map clip and the Keg Island current.

## Check
- An old Web3Forms key was in the removed project brief: rotate it if still active.

More history: `Sites\HANDOFF-ISLAND-STATIONS.md`, `Sites\marketing\sti\3d-print-listings-2026-12-13.md`, `Sites\marketing\sti\outreach-and-backlinks-2026-12-16.md`, `Sites\marketing\SEO-AEO-PLAYBOOK-AND-AUDIT-TOOL-SPEC.md`.

## Done
- 2026-12-16 (Rollback note): Pre-session baseline commit is `fa27e20`. Commits `cdc0194` (Round 1: inline MailerLite forms, titles/metas, static tide guide & Megalodon chart, static FAQ/WebApp schema), `539c95b` (Why Won't AI fixes: <60-char titles, <155-char metas, async icon font preload, em-dash cleanup), and `c17b1bf` (Round 2: `sameAs`, `llms.txt`, local info-gain, Answer-First boxes, 3 new cluster pages) can each be reverted independently (`git revert <sha>`) or per file (`git checkout fa27e20 -- <file>`) if GSC metrics dip after a 2-to-3-week settling window.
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
