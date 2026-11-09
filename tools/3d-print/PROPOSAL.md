# 3D print files: proposal for the site

Status: files built on branch `feature/3d-print-files`. Nothing is linked from any page and nothing is live. Rob decides everything below.

## What was built

| Item | Files | Fits |
|---|---|---|
| Megalodon tooth stand | small, medium, large STL | 2 to 3, 3 to 4, 4 to 5 in slant height |
| Shark tooth box, 3x3 | box + lid STL | teeth under 1 in (28 mm cells) |
| Shark tooth box, 5x4 | box + lid STL | teeth under 3/4 in (20 mm cells) |

- Parametric sources in `downloads/3d-print/*.jscad.js` (JSCAD, runs in the browser at openjscad.xyz or in Node). `tools/3d-print/build.js` rebuilds every STL and preview PNG and checks each mesh is closed and fits a 220 x 220 mm bed. All seven parts pass.
- No supports on any part. Stand (redesigned Nov 9 from Rob's photo of a store-bought stand): tooth tip down in a small dish in the base, leaning back 10 degrees on a Y-shaped cradle on a short post, with SHARKTOOTHISLAND.ORG cut into the sloped front of the base. Box lid has "SHARK TEETH" and "SHARKTOOTHISLAND.ORG" engraved on top. Both labels are parameters and can be blank.
- `PRINT-NOTES.txt` has print settings, fit tuning, and the license.

Not yet verified:
- No test print. Lid fit (0.15 mm clearance) and how stable a real tooth sits on the stand are design estimates. Rob should print one stand and one box before release.
- The openjscad.xyz "drag the file in and edit" path has not been tried in a browser.
- OpenSCAD was the first choice (it is what Printables and Thingiverse customizers use) but running it was blocked in this session, so the sources are JSCAD. An OpenSCAD port is possible later if Rob wants it.

## Search demand (Ubersuggest, US, monthly, pulled Nov 9, 2026)

| Keyword | Volume | Intent |
|---|---|---|
| shark tooth display case | 320 | buying |
| shark tooth display | 320 | buying |
| shark tooth box | 140 | buying |
| megalodon tooth stand | 110 | buying |
| megalodon tooth display | 110 | buying |
| shark tooth display ideas | 110 | informational |
| megalodon tooth display case | 70 | buying |
| megalodon tooth display stand | 50 | buying |
| shark tooth display stand | 30 | buying |
| megalodon tooth stl | 20 | none listed |
| megalodon tooth stand stl, megalodon tooth stand 3d print, shark tooth 3d print file, megalodon tooth stl file | 0 | |

Semrush was not used: the account needs more API units for this lookup.

What it means: almost nobody searches for the STL. People search for display stands and cases, mostly to buy, and those results belong to shops. The page that fits SharkToothIsland.org is an answer to "shark tooth display ideas" (110, informational, the only non-shopping term) that includes free print files as one of the ideas. Volumes are small; this is a list-building and goodwill piece more than a traffic piece.

## Proposed page

`shark-tooth-display.html`, title "How to Display Shark Teeth (Free 3D Print Files)".

1. Short intro: you found teeth, here is how to keep and show them.
2. Display ideas, plain and sourced: sort by size in a compartment box, label with date and place found, stand a big tooth upright, keep fossils out of strong sun and away from vinegar or cleaners.
3. Free 3D print files: one card per item with a preview image, sizes, and a download button. Link to `PRINT-NOTES.txt`.
4. "No printer?" line pointing to a local library makerspace.
5. Links to identify.html, finds.html, and the field guide download.

Copy rules: no hype, no em dashes, Mozy only in the footer. CLAUDE.md says "real photos only". The previews are renders of the models, not photos. Proposal: Rob prints the parts and photographs them with real island teeth; use those photos on the page and keep the renders only as small "what is in the file" thumbnails, or not at all. Rob's call.

Technical: new Tailwind config in `tools/speed/cfg/` and a built `css/tw/shark-tooth-display.css`, icons from the existing list (`download` is already on it), add to `sitemap.xml`, add `stiTrack('file_download', ...)` per file.

## Email gate: recommendation

Recommend: soft gate, same as the field guide. The download buttons show after the MailerLite signup ("SharkToothIsland.org signup" form, with a new `signup_source` such as `3d_print_stand`), with a small "skip, just download" link under the form.

Why:
- The list is the goal, and people who print a stand for their tooth are good list members.
- The files will be public anyway. GitHub Pages serves them at fixed URLs, and the field guide PDF works the same way. A hard gate only adds friction, it does not protect anything.
- 3D print users expect free files with no signup (Printables and Thingiverse norms). A skip link keeps goodwill and keeps the page useful to people who will never sign up.

Alternative if Rob wants more signups: hard gate with no skip link, same as the field guide today. Expect fewer downloads.

## Hosting the files

- Zip each item (stand: 3 STL + source + notes; box: 4 STL + source + notes) so one button gets everything. Under 1 MB each.
- Optional, later: post the same files on Printables and MakerWorld with a link back to the page. That is where people looking for print files actually search, which the numbers above suggest. Posting is outward-facing and under Rob's account, so it is only a suggestion.

## License: recommendation

CC BY-NC 4.0 (already written into the files as the proposed license).
- BY: anyone who shares the files has to credit SharkToothIsland.org, which brings links back.
- NC: stops sellers from printing and selling the stands. Tooth stands are sold by fossil shops, so this matters.
- Allows remixes, so people can adapt the sizes and share them.

Other options: CC BY 4.0 (more sharing, allows selling prints), CC BY-NC-SA 4.0 (remixes must carry the same license). Change the two source headers and PRINT-NOTES.txt if Rob picks another.

## Update Nov 9: plan agreed with Rob

- **All files free on the site**, plus a "buy one ready-made" link to Amazon for people without a printer, for both the stand and the box, once listings exist. The page says ready-made versions are coming; no Amazon link yet.
- **Renders go up for now.** Rob prints them and real photos replace or join the renders after. Each image is captioned as a render.
- Making the designs ready to sell is later work.

Built on this branch (not live):
- `shark-tooth-display.html`, its Tailwind config (`tools/speed/cfg/shark-tooth-display.config.js`) and CSS (`css/tw/shark-tooth-display.css`), and a sitemap entry. No other page links to it yet; adding nav or footer links touches every page, so that waits until after the `fix/fact-check` branch merges.
- Two ZIPs in `downloads/3d-print/` (stand, box), built by `tools/3d-print/build.js`.
- Soft email gate: the first download opens a dialog with an optional MailerLite signup (`signup_source` "sharktoothisland.org/3d-prints (stand|box)") and a "No thanks, just download" button.

Still open for Rob:
- CLAUDE.md says island content never plugs Mozy. If Mozy is the Amazon seller, the buy link is a change to that rule. Rob's call.
- License on the page is CC BY-NC 4.0, which says others may not sell prints. Rob can still sell his own.
- The "open the source file at openjscad.xyz" line has not been tried in a browser yet.

## Decisions for Rob

1. Approve the designs after a test print (or ask for changes: sizes, labels, lean angle).
2. Gate: soft gate with skip link (recommended) or hard gate.
3. License: CC BY-NC 4.0 (recommended) or another.
4. Photos: print and photograph, or allow renders.
5. Whether to post on Printables and MakerWorld.
