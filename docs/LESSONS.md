# Lessons — Fotollection

> **Status:** Living · **Last reviewed:** 2026-11-19
>
> What each debugging session taught us, so the same mistake is not made twice. The [Rules](#rules) table comes first and is read in full at every task; each entry below carries an **Area**, so the entries for a task are found by area. Every bug that took more than one look to find gets an entry here in the same commit as its fix ([DOCS_GUIDE.md](DOCS_GUIDE.md) §2). Newest first. Each entry says what we saw, why it happened, the fix, and the rule to follow from now on. Performance-only lessons stay in [OPTIMIZATION.md](OPTIMIZATION.md) (for example §4.3.1, interactive work off background queues).

## How we debug

1. **Measure or observe before guessing.** The v0.6.0 plan assumed a 32 MP preview might be built; measuring first showed the preview was already capped at 1600 px, and the real gap was zoom ([RESULT.md §11](RESULT.md#11-preview-and-zoom-cost-v060)).
2. **Split the path and log both ends.** A temporary log on the UI side (what was asked) and one on the Rust side (what was answered, how long) tells which layer fails in one try. Name them `DEBUG-…` and remove them before the commit (`grep -rn DEBUG ui/src src-tauri/src` must be empty).
3. **Reproduce with the user's photo when the user sees it.** A synthetic test passed while the real app was soft: unit tests prove the pixels, only the real webview proves what is shown.
4. **When the app hangs, look at every thread before guessing:** `sample <pid> 3` on macOS names what each thread waits for. Rust threads all idle with a spinner on screen means the UI never asked; threads waiting on each other is a deadlock (2026-11-05).
5. **Write the lesson here** before moving on.

## Rules

Read this table in full before any task; then read in full every entry whose Area matches the task: `grep -n -A2 '^### ' docs/LESSONS.md | grep -B2 'Area:.*<area>' | grep '### '`. Then search by the symptom too (`overflow`, `cut`, `wrap`, `clip`): an app entry often holds the website's rule (2026-12-06).

### ui-layout

- A button beside a field sits on the field's line; every tab of every panel has a scene, its folded cards opened. Kept by: UI-LAYOUT-025, the `Pro panel: Print` scene (`side-panels.mjs`).
- An inset is measured from what shows, the same on every side, a row's own gap counted. Kept by: no machine check yet.
- Two 32 px controls one under the other are two rows 12 px apart, never one field's 6 px. Kept by: no machine check yet (STYLE_RULE §4 table).
- Measure every new row, column, control or summary at 1180 px and the narrowest panel, in Vietnamese and Hungarian, with its longest text, before keeping it. Kept by: `MEASURE=1` (UI-LAYOUT-001).
- Words in a flex row get `min-w-0`, `truncate` gets a width (`w-full min-w-0`), a button stops at its container (`max-w-full`); app and website: a badge that can hold a long state wraps inside its box (`max-width: 100%`), never `nowrap`. Kept by: UI-LAYOUT-001 and the long custom size stress fixture; on the site `site/screenshots/site-layout.mjs` (in `check-site-i18n --build`).
- Nothing jumps: a box that holds something that comes and goes has a fixed size, and what a first change reveals is there from the start, off. Kept by: UI-STABLE-001.
- What changes in turn (a photo behind a choice, a rotating word) stays mounted and only its opacity changes; never a `key` that remounts it to replay an animation: a remount flashes on a phone and moves what is centred. Kept by: no machine check yet.
- A new control is pressed in a scene, not only shot: what was pressed stays within 1 px, no panel's foot or bar resizes, no scroll moves on its own for 2 s. Kept by: UI-STABLE-003 (`site/screenshots/side-panels.mjs`), the style-audit skill §4.
- A bar or foot that holds actions is always there, its actions disabled until there is something to act on; a side panel keeps what the user looks at when content above it grows. Kept by: UI-STABLE-003; `SubToolbar`, `useScrollAnchor` in `SidePanel`.
- A card whose height depends on an answer from Rust shows the last answer (`.data`, kept across remounts), never `return null` per photo. Kept by: no machine check yet.
- A box that clips is sized for everything it draws (rings, knobs, the scroll bar); a popup is placed after measuring it, the title bar a collision edge; app and website: overflow is measured against every box that clips (a table's scroll box), never the page's `scrollWidth` alone, in WebKit too. Kept by: UI-LAYOUT-016, UI-LAYOUT-021; on the site `site-layout.mjs`.
- A picture is checked in the frame that shows it, on the built page; a carousel picture is the whole window at 1600 × 1000. Kept by: `check-site-i18n` (carousel sizes).
- A picture inside a popover or anything closed is inlined or loaded with the page, never lazy. Kept by: `check-site-i18n` (lazy in a popover).
- Pictures laid over each other (a before and after) keep one shape at every width; a shared include that changes by width (`shot.html`'s phone crop) is checked on every page that includes it, at 390 px too. Kept by: `check-site-i18n` (the makeover's `wide=true`).
- A crop of a picture shows what its caption says: read the caption, place the crop, then check its letters. Kept by: no machine check yet (UI-VISUAL-003 by eye).

### ui-blocks

- A meaning that recurs (remove, reset, chosen, a menu, a dialog form) is a block in `components/` before its second use, and a check refuses hand-made copies. Kept by: `check-lego` (`npm run lint`).
- Before a new control or a copy, use the app's block for that job, checked against STYLE_RULE §4: a copy spreads its faults. Kept by: `check-lego` (`InputGroup`, `position=`).
- A size a family of blocks shares is set once in the block; a block that places something absolutely keeps room for it beside it. Kept by: `check-lego` (pop-up widths), UI-LAYOUT-022.
- A new state or variant of a shared block is checked in both themes, in dark against its `dark:` and `hover:` utilities. Kept by: UI-STATE-009.
- A rule for one block names that block's own mark, never a shared class it happens to sit in (the website's `.cta`). Kept by: no machine check yet.
- A look seen wrong in one place is fixed in its block, never redrawn beside it (the website's `.badge`: one block, variants change colours only). Kept by: `check-site-i18n` (1b, the state-badge include).
- A block that is not a stack resets what its folds read from the stack around it (`--stack-gap`), and the measure opens and folds its groups both ways. Kept by: UI-LAYOUT-002 on RollSense's panel (folded years).
- A theme's colour is a literal value, never a `color-mix` of two far hues, and a theme that changes the accent changes the shade its lips and shadows mix with. Kept by: no machine check yet (UI-MANUAL-009 by eye, both themes).
- A row that is itself the control draws its check box as a picture, never a second control inside it. Kept by: UI-A11Y-002 (axe nested-interactive).
- A new website page takes its actions, badges and notices from the site's blocks as STYLE_RULE §4 draws them (`.button`, `.alert-danger`, a badge raised a step below a button, a state badge solid with its icon), never a text link or a flat badge made for the page. Kept by: no machine check yet (the style-audit skill).

### text-i18n

- A text check runs in a language longer than the source (Vietnamese, Hungarian, `en-XA`), where a cut or stale answer shows. Kept by: `MEASURE=1` in hu and `en-XA`.
- A measure of text is redone when the fonts load; a change of face is checked on Vietnamese at its smallest size, two lines deep. Kept by: `FitText` refit on `document.fonts`.
- Every site text is checked in every published language from the built pages, with every optional data file present. Kept by: `scripts/check-site-i18n.mjs --build`.
- Website words are polite and neutral: a headline names Fotollection, never "the app"; each lead and caption one complete sentence, never a clipped phrase before a colon. Kept by: `check-site-i18n` (`scripts/site-register.json`).
- The interface speaks in labels and one technical sentence, never a story, a reassurance or a roadmap; a shortcut is `{{mod}}`. Kept by: `check-i18n` (interface-voice list on en.json).
- Vietnamese text names the software in the third person, Fotollection or the part of the interface, in technical words: never "app" or "nó". Kept by: `check-site-i18n` (vi.yml and USER_GUIDE.vi.md).

### rust-concurrency

- Never block, sleep or wait inside a rayon job, and never hold a lock across rayon work: waits belong to plain threads (learnt three times). Kept by: `develops_asked_while_one_runs_all_finish`.
- Work that runs behind a lock gets its own pool, one no caller waiting for that lock can hold. Kept by: `develops_asked_from_the_whole_global_pool_all_finish`.
- Hold one lock at a time; where two are held, take them in the fixed order of the two-locks entry; a read lock is no exception. Kept by: no machine check yet.
- Every thread and pool goes through `supervise::spawn` or `pool::contained`, and locks are `fotollection_core::lock`'s, which heal a poison. Kept by: `clippy.toml` `disallowed-methods`.

### decode-third-party

- A decoder's "ok" is not trusted: a fast decoder only on the layouts a test proves, damaged copies run through every fallback reader. Kept by: the JPEG layout corpus and the cut-to-40 % test.
- Before trusting a library's field or a platform API, write and read it back, log what it hands over, read its source. Kept by: `fr_072_png_gamma_is_converted` (one case).
- Every format is measured on a real sample before building on it, and every pattern or offset is tested with its origin moved off zero. Kept by: no machine check yet.
- Before swapping a library that draws or decodes, record what the old one produced at the level everything is built from, and explain every difference from the new one's source. Kept by: `fr_134_text_renders_as_before`.
- What a parser allocates from a file's numbers is bounded and mutation-tested for memory and time. Kept by: `font_mutate`, `raw_mutate`.

### image-colour

- Score every variant on the charts or the full measurement before naming it; ship the measured one under an honest name. Kept by: no machine check yet.
- A selector agrees with the measurement it stands in for; never pick the reference by the quantity measured, and check the ground truth first. Kept by: `preset_bench` pairs from the XMP.
- A resampling or lookup claim is tested over its whole range (Nyquist pattern, dark ramp), not one factor. Kept by: `fr_072_straightened_reductions_do_not_alias`.
- An image method is chosen on its pictures from real frames as well as its scores, and scored where no truth exists (what it invents). Kept by: `highlights_bench` (*guess*, `--png`), `fr_112_a_white_sky_by_branches_stays_white`.

### release-ci

- A check added to `check-docs.sh` that runs a script reading an npm package installs that package in the `docs` workflow, which has none. Kept by: CI's `docs` workflow.
- After every push, look at every workflow it started (`gh run list`), CI and pages too, not only the one expected (learnt three times). Kept by: no machine check yet.
- Every check CI runs also runs locally before a push; when one fails only in CI, its twin joins the local checks. Kept by: `check-lego`, `check-docs.sh`, `check-docs-with-code.sh`, `cargo deny check advisories licenses bans sources` in the pre-push hook.
- A new crate passes `cargo deny check advisories` before its first commit; one that calls the OS is read for its Windows path, and a crate with its data bundled, the same on every system, is preferred. Kept by: the pre-push hook (advisories when a manifest changes).
- What only CI, the bundler or a release runs is proved before the release: installers workflow, dry run, a green push. Kept by: the `installers` workflow.
- Never write "supports" before it is tried on every system; `cfg(windows)` code is grepped, since this Mac cannot compile it. Kept by: CI's `build (windows-latest)`.
- Code split by `cfg(target_os)` gives each system a whole statement of its own, never a placeholder value the other branch fills (`let child = None` then `child.unwrap_or_else`): clippy on the systems this Mac cannot lint reads the placeholder as dead code. Kept by: CI's clippy on Linux and Windows.
- A page and its stylesheet and scripts ship as one: every `/assets/css` and `/assets/js` link carries its content's hash (`| bust`), so no visitor sees a new page on old CSS. Kept by: `check-docs.sh` (no such link through `relative_url`).

### resources-tooling

- Run `scripts/resources.sh`; with little memory build with `CARGO_BUILD_JOBS=4`, never beside the dev app, large files one at a time, nothing kept in `/tmp`. Kept by: `scripts/resources.sh`.
- Free disk with `scripts/clean.sh`, never part of a profile; on `Undefined symbols`, `cargo clean -p fotollection-core`. Kept by: `scripts/clean.sh`.
- A check meant to stop a deletion is an `if` read before it, never a link in a `&&` chain whose success means "go". Kept by: no machine check yet.
- Finish edits before a build, wait for the dev app's rebuild before tests, stop it before a demo recording. Kept by: no machine check yet.
- Run only the formatters and tools the project declares; never `npx` one it lacks. Kept by: no machine check yet.

### measure

- We build an app, not a measuring lab: a number is measured again only when its code changed or a regression is suspected, never to polish the page; the website tells a rounded, relative story from the results already committed (owner, 2026-11-21). Kept by: OPTIMIZATION §1 rule 7, CLAUDE.md rule 3.
- A model's choices follow what the metadata knows (the route by source), and a selection rule's margin exceeds its noise: judge the newly named photos (≥ 75 % on ≥ 30) and release on a blind random sample. Kept by: ADR-0059, RESULT §42.
- A zero-shot label set is measured on every kind of roll it meets, counting the unnamed and the catch-all's share, its misses looked at before a label is dropped. Kept by: OPTIMIZATION §5 (2026-11-19), `clip_bench`.
- Memory is judged on the footprint of every process the work uses, summed at each instant, and growth on many repeats of one input; a system framework that keeps memory is moved to a child, not tuned. Kept by: `os_decode_child` (the test process flat over 8 develops, the child must serve them).
- A result is committed with the charts drawn from it, and a number that leaves a page keeps its row on the Wiki with its date and its measure (resident memory or footprint, never compared). Kept by: `check-docs.sh` (every chart `bench/chart.mjs` draws matches `bench/results`).
- A comparison with an older Fotollection builds that code and runs both the same hour; an old log mixes the machine's change with the code's. Kept by: no machine check yet.
- Measure or observe before guessing; read the checker's or dependency's source before a third guess. Kept by: no machine check yet.
- Check that a benchmark measures what the app does, and time each stage of one item, before optimizing a number. Kept by: `measure_folder` mirrors the app.
- Measure one step of a gesture before and after a change; count pixels on a zoomed screenshot, never by eye. Kept by: `measure_preview LOOK_DRAG=1`.
- A benchmark runs on a quiet machine, the median of five runs with their spread, and a change is kept only when it beats that spread (OPTIMIZATION §1, rule 6). Kept by: `scripts/resources.sh` (load against the cores).
- A cheap similarity (a perceptual hash, a name, a date) finds candidates; a decision that hides or deletes a photo needs a proof on the pixels, scored on the owner's labels. Kept by: `fr_015_the_proof_tells_copies_colour_versions_and_two_screens_apart`.
- A labelled set holds the kinds of photo users bring (a trip, a street, a forest), not only the roll it was tuned on; a broad zero-shot label keeps its kinds apart, never one mean of them. Kept by: `fr_141_clip_reads_a_subject_by_its_own_text` (autumn trees name scenery).

### checks

- An include reads only what it assigns or is passed: a variable from the layout or another page is empty there, and a `{{ }}` inside a filter's string is never filled. Kept by: `check-site-i18n --build` (empty links, template text, lazy pictures inside a `<details>`).
- A check or fixture is shown to fail on the old code before it is trusted, and a new detector runs twice on an unchanged build. Kept by: no machine check yet.
- A check covers only what it reads and the cases it has: widen what it reads, walk folds, give states the demo lacks a stress view. Kept by: `ui-check` stress views.
- A check runs as the app runs: scroll bars, fonts, the window's chrome, popups opening both ways. Kept by: the harness's scroll bars, UI-LAYOUT-021's macOS case.
- Never chain on a piped gate: run a gate once on its own, then chain with `&&`. Kept by: no machine check yet.
- A gate runs on every path its check reads, not only the folder it lives in. Kept by: the pre-push hook's UI lint and CI's paths on `site/_includes/manual-short-*`.
- A harness waits only for what the screen shows (a lazy picture out of view never loads in WebKit), and a pass that stops early is read as a failure of every view after it. Kept by: `shoot.mjs` `open()`.
- A measure finds a block by its own mark (a token class, `data-slot`, a role), never by a utility class a refactor may rename; a column that turns to "–" fails the table's diff, never passes as "nothing to measure". Kept by: the measure table compared before and after a refactor (no machine check yet).

### docs

- A code commit holds its doc; before a push, and after a cherry-pick, run `check-docs-with-code.sh <base>..HEAD`. Kept by: `scripts/check-docs-with-code.sh` in CI.
- A fact lives in one doc and the others link to it; when a fact moves, grep every doc for its old value. Kept by: no machine check yet.
- A heading renamed or removed is grepped as `#its-anchor` in every doc. Kept by: `check-docs` (links and their anchors, as CI's lychee).
- When work moves to another release or quarter, grep every doc for the old version and change it in the same commit (ADR-0053; the audit of 2026-11-16 found about 110 stale lines). Kept by: `check-docs` (ROADMAP and STATUS quarters), no check for prose yet.
- A released version's CHANGELOG section is frozen: new lines under `[Unreleased]`, found by its heading. Kept by: `check-docs-with-code.sh` (released sections).
- Text is checked by code point: no mojibake, U+FFFD or invisible control character. Kept by: `check-docs.sh` (broken encoding).
- Copy a link from its file name, keep markers out of headings, and say "planned" for what is not built. Kept by: `check-docs.sh` link check, CI's lychee.

### state-cache

- The right column is the folders shown's: every command that feeds it takes `folders` (empty is the Workspace). Kept by: `fr_030_the_camera_clocks_are_the_folders_shown`; STYLE_RULE §4.
- A task's progress total counts only what it will tick, every item ticked on every path (skipped, failed, cancelled), so a progress always ends. Kept by: no machine check yet (`prove_duplicates`, 2026-11-19).
- Cached state names its owner, bound and evictor; a value made in two places is made in one function; test every consumer with the cache empty. Kept by: the per-caller cache tests.
- A fix that changes the pixels of files already seen bumps the cache version; a thumbnail's key carries its look. Kept by: `thumbs::CACHE_VERSION`.
- Data more than one component shows is a shared store; a setting that changes a list is announced by Rust once stored. Kept by: no machine check yet.
- A queue of work lives in Rust and the UI only shows it; a command never answers with another task's id, and a pass over part of the library replaces only that part's results. Kept by: `fr_141_ten_folders_asked_in_turn_are_all_read`, `fr_015_two_folders_proven_in_turn_keep_their_duplicates`.
- A live save is a draft: history waits for the end of typing, only the latest answer applies, a focused field takes no outside value. Kept by: `fr_077_a_draft_of_an_address_gives_way_to_the_whole_one`.

### print-post

- What passes through a service (the post, a kiosk) follows that service's layout documents, and the real thing is tried once. Kept by: `fr_073_the_posts_coding_zone_stays_free`.
- A board for such a layout is checked against the service's figures before it is chosen; a reviewer who knows only the rules reads the render. Kept by: `fr_130_nothing_but_the_stamp_in_the_postmark_zone`.
- A rule is read in full from its source, provisos included, before it constrains a layout. Kept by: no machine check yet.
- Every change is checked in Collage mode too: two photos a sheet, each with its own edits, no pick, postcards. Kept by: no machine check yet.
- A fit check counts only what prints, tested on text as the field sends it; ink is measured from the outline. Kept by: no machine check yet.

### spec-request

- When the owner says "like X", list every section of X as built, later or never before building. Kept by: no machine check yet.
- A visual rule described in words is restated with numbers and gets a yes before coding. Kept by: no machine check yet.
- A layout with a chosen board copies the board's measured numbers and has a test per part against them. Kept by: `fr_130_the_upright_card_matches_board_a` and its siblings.
- When a feature moves to a new place, re-read the decisions that held only because of the old place. Kept by: no machine check yet.

## 2026-12-06

### A long badge was cut inside the Sony table on an iPhone, a day after the badges were unified (site)

- **Area:** ui-layout, ui-blocks
- **Seen:** on 2026-12-06 the owner sent iPhone screenshots (390 px, Vietnamese, dark): the red "Firmware có chữ ký: không chạy được ứng dụng" badge was cut at the card's edge in the Sony table; long badges never wrapped; a project card's state badge sat beside its title, or wrapped under it indented, by the title's length. "Why did it break again when it was just fixed, and why is the rule in LESSONS not read?"
- **Why:** the unified `.badge` (2026-12-05) took `white-space: nowrap` with no `max-width`. In the phone row (`grid-template-columns: 1fr auto`) a track's minimum is the one-line badge, so the table grew past its card and `.table-scroll` clipped it; iOS hides the scroll bar, so only the cut words showed. A heading's badge kept `margin-left: 6px` when it wrapped. The check measured `document.documentElement.scrollWidth`, which never sees overflow inside a scroll box. The rules were written (a button stops at its container; a box that clips is measured against what it draws; stress the state the demo never reaches) but tagged for the app, and the lessons were searched by the site's area only. Once badges wrapped, a 320 px table was still 15 px too wide: the tables' 8.5 rem floor on the first column (`.table th:first-child`) plus the line badge.
- **Fix:** `.badge` wraps (`max-width: 100%`, 1.5 lines for Vietnamese marks, 2 px padding so one line stays 26 px); a heading holding a badge is a flex row on a wide screen and a column on a phone, the badge flush left under the title; the fold's second row grows with a wrapped badge; the phone table's model cell drops the 8.5 rem floor. `site/screenshots/site-layout.mjs` (run by `check-site-i18n --build`, so by `check-docs.sh` and the pages workflow, which now installs Chromium and WebKit) opens the home and every Resources page in every published language at 320 and 390 px in Chromium and WebKit, then again with the language's longest state in every state badge, and fails on a badge past its cell, heading, card or clipping box, a table wider inside its scroll box, a phone heading's badge beside or indented from its title, and a `nowrap` badge. On the old CSS it failed 8,413 times (the Sony table in vi, de, fr, hu, cs and pl; Canon and Magic Lantern; every heading badge); it passes now. Keeping table badges on one line on desktop was tried and dropped: vi and de overflow even at 1024 px.
- **Rule:** a layout check measures every box that clips, in WebKit as well, with the longest words; lessons are searched by symptom (overflow, cut, wrap) as well as by area, since an app rule often holds for the site.

## 2026-12-05

### The Resources pages were built with hand-made links, badges and a notice, and the owner corrected them four times (site)

- **Area:** ui-blocks
- **Seen:** on 2026-12-05 the owner sent four screenshots in a row: the project links were underlined text, not the site's buttons; the "no longer updated" badge was green and flat; every other badge was flat; the notice above the projects was a plain card. "I already have full style docs, why must so much be fixed?"
- **Why:** the pages were drawn from the site's general classes (`.more`, `.badge`, `.card`) without reading STYLE_RULE §4, which the website follows too: actions are raised buttons, a badge is raised a step below a button, a state badge is solid with white words and its own icon, a warning every visitor must read is red (`.alert-danger`). The style-audit skill was not run for a website page.
- **Fix:** the project, source, questions, maker and brand links are `.button`s (the project's site in the brand face); every badge has the chip's 2 px lip; the states are solid danger red (CircleAlert) or warning amber (TriangleAlert); the notice wears `.alert-danger`'s red.
- **Rule:** a new website page is checked against STYLE_RULE §4 and the site's existing blocks before the owner sees it, in both themes.

### The website's badges were drawn four ways, and the Resources cards placed their buttons by their words (site)

- **Area:** ui-blocks
- **Seen:** on 2026-12-05 the owner sent the hero's badges beside the NOVA page's: "the badges are fragmented, not reused properly". The base `.badge` was flat; the hero redrew it with a button's 3 px lip and lift; `.badge.shield` brightened on hover; the Resources pages drew a third depth with a 2 px lip on `.rsc-tags .badge, .rsc-table .badge, .rsc-status` and fixed the serif heading font only in `h1` and `h3`; the state badge's markup and icon were written out five times. In the same hour: the maker cards' buttons sat at a different height in each card of a row, and the guide's source line touched the folds above it.
- **Why:** each page fixed its own badge where it was seen instead of changing the block, so every fix added a copy; a card's buttons followed its text because nothing put them at its foot; the folds' grid had no bottom margin, while the home page's `.cta` keeps 12 px under it for its line.
- **Fix:** one `.badge` in `site.css` holds the depth (the top light, a 2 px lip of its own face or `--lip-color`, a small shadow), the body font, the icon size and no hover; `brand`, `warning` and `danger` only change its colours, and the hero's row only its height. `badge-state.html` draws a state badge with its icon. A Resources card whose last child is `.rsc-links` is a column with the buttons at its foot (`margin-top: auto`); a line right after a `.cards` grid or a `.table-scroll` table stands 12 px off (`:is(.cards, .table-scroll) + p`), as under `.cta`; the first fix went on `.rsc-folds` alone and the owner found the same touch under the camera tables minutes later, so the rule moved to the blocks and a scan of every English page found no other line under 12 px. `check-site-i18n` fails on a `.badge` rule elsewhere that sets depth, font or hover and on a hand-written state badge, shown failing on the old CSS (3 rules) first.
- **Rule:** a look seen wrong in one place is fixed in its block, never beside it; a row of cards puts its actions at the same foot; a line under a block takes the spacing the home page gives the same pair.

### The Resources project pages were checked by their CSS, not by their content: an empty table, a button twice, badges and folds out of line (site)

- **Area:** ui-blocks
- **Seen:** on 2026-12-05 the owner found, one after another: CHDK's page showing a table head with no row under a heading that touched it; Magic Lantern's page with two "Go to the project" buttons (the header's and one under the guide's lead); state badges trailing each row's firmware at a different place; model folds of three heights, a badge pushed to a second line in some; and several folds open at once.
- **Why:** the pages were built from a template and checked on the projects with full data (NOVA, Recipe Lab); the ones with no camera list or no guide were never opened, and each look was judged on one row, not on the column or the row of cards.
- **Fix:** a project page's table comes with its lead and only when cameras.yml lists a model (else the line to the project's own list, CHDK's 157 models, recounted from its build page); firmware and state are columns of their own (`resources-fw-state.html`); the guide's fallback button is gone; every model's fold has one shape (the name across the first line, other names and the badge on the second, a 28 px row) in folds at least 380 px wide, and `name` keeps one open at a time.
- **Rule:** a page made from a template is opened for every data case it can meet (no rows, no guide, a state, the longest name) before the owner sees it; badges in a list sit in a column of their own.

### The Vietnamese manual and site still said "app" and "nó" (text)

- **Area:** text-i18n
- **Seen:** the owner found "Từng bước, đúng như app hiển thị" at the top of the Vietnamese manual, after asking before for no "app" and no "nó"; the manual held 27 "app" and 59 "nó", the site's words 25 and 15.
- **Why:** the rule lived only in conversation; nothing checked it.
- **Fix:** every sentence rewritten, naming Fotollection or the part of the interface; `check-site-i18n` fails on "app" or "nó" in `vi.yml` and `USER_GUIDE.vi.md`, shown failing on the old text (60 lines) first. Names such as App Store, AppImage and PlayMemories Camera Apps stay.
- **Rule:** an owner's wording rule becomes a check in the commit that applies it.

### The Resources pages' link previews showed a stretch of the language file in their shield (site)

- **Area:** checks
- **Seen:** the first `og.mjs` run for the new Resources pages drew, under each card, the shield line followed by the next keys of the file (`perf_sense_title: …`), in all nine languages.
- **Why:** the script that wrote the cards copied the shield of `og_card_wiki` with a regular expression in `(?ms)` mode; with `s`, `.*` ran past the end of the line to the end of the file. Nothing checked that a card's words are one line, and the site build passed, because the value was still valid YAML.
- **Fix:** each card's shield is the Wiki card's own line again; `check-site-i18n` fails when a link-preview card's line holds a line break, shown failing on a planted one first.
- **Rule:** a value copied by a script is read back on the page it lands on (here the preview image) before it is trusted; a regular expression meant for one line never runs with `s`.

## 2026-12-04

### The Wiki's makeover overflowed its frame on a phone: today's layer was the 4:5 phone crop (site)

- **Area:** ui-layout
- **Seen:** the owner, on a phone (2026-12-04): on the Wiki the v0.14 layer of the makeover ran far below its frame, over the caption, while the v0.12 layer under it kept the frame's 16:10. Measured at 390 px: the old layer 358 × 231, the new 358 × 443, served as `grid-phone-vi-dark.webp`.
- **Why:** the makeover lays `shot.html name="grid"` over the v0.12 window. When `grid` got its phone crops for the landing page (FR-135, FR-141), `shot.html` began serving the 4:5 crop below 600 px everywhere it is included, the makeover too; nothing measured two layers against each other, and the website's phone checks look only at the landing and Features pages.
- **Fix:** `shot.html` takes `wide=true` to keep the whole window, and the makeover passes it; both layers measure the same at 390 and 1280 px in Chromium and WebKit, and the old includes measured 231 against 443.
- **Rule:** see the Rules table (ui-layout): pictures laid over each other keep one shape at every width; a shared include that changes by width is checked in every page that includes it.

## 2026-12-02

### The touch measure kept judging text that scrolls, after the fix that skips it (checks)

- **Area:** checks
- **Seen:** the Print sheet's last cards were still flagged inside the home indicator (2026-12-02) after `scrolls(el)` was added to skip what a scroll moves clear; a debug line showed the scroll found (1,600 px in a 401 px viewport) and the row judged anyway.
- **Why:** `!scrolls(el) && top < a || bottom > b` reads as `(… && …) || bottom > b`: the skip guarded only the top edge.
- **Rule:** a guard added to an existing condition wraps the whole old condition in parentheses; a check's new exception is shown to drop exactly the cases it names (rerun and count), never assumed from the code.

## 2026-12-01

### The measure lost a column without failing: it found Fields by `space-y-1.5` (checks)

- **Area:** checks
- **Seen:** after the blocks moved to density tokens, the `MEASURE=1` table's *fieldGap* read "–" on every view, and the UI cases still passed; the full matrix also re-approved six pictures, which a pixel compare against `HEAD` showed were only the version number (v0.14.3 → v0.14.4) and the CHANGELOG's new lines in *What's new*.
- **Why:** `shoot.mjs` found a Field's stack by its utility class (`section .space-y-1\.5`), which became `space-y-field`; a column with nothing found prints "–", which no rule failed. Pictures that show the version or the CHANGELOG change with every release and every note.
- **Fix:** the selector reads `.space-y-field`; the table was diffed against the run before the refactor, identical. The pictures were approved after the pixel compare.
- **Rule:** see the Rules table (checks): find a block by its own mark, and diff the measure table around a refactor; a "zero diff" claim is checked pixel by pixel against `HEAD`, not by the harness's tolerance.

### The welcome flashed on an iPhone at every language tap, and every 2.4 s (UI)

- **Area:** ui-layout
- **Seen:** on the iPhone (the iOS app's WKWebView), tapping a language flashed the whole welcome, and so did the greeting changing on its own every 2.4 s.
- **Why:** the backdrop `<img key={backdrop}>` and the greeting `<p key={turn}>` were remounted to replay a fade-in: the new photo started transparent over the dark stage while it loaded and its full-screen blur was drawn again, and each greeting had its own width, so the centred column moved under the frosted glass.
- **Fix:** `LanguageBackdrop` keeps every country's photo mounted and crossfades the chosen one (`motion-fade`); the greetings share one grid cell, as wide as the longest, only the shown one opaque. The desktop welcome uses the same pieces.
- **Rule:** see the Rules table (ui-layout): what changes in turn stays mounted, only its opacity changes.

## 2026-11-21

### CI's docs check red on a package the Mac had (release-ci)

- **Area:** release-ci
- **Seen:** the push of v0.14.4 turned the `docs` workflow red: `bench/chart.mjs`, run by `check-docs.sh` since the stale-chart check of 2026-11-21, could not find `js-yaml`; every local run had passed.
- **Why:** this Mac has the workspace's packages installed; the `docs` workflow runs on a bare checkout with no `npm ci`.
- **Fix:** the workflow installs the one package the check reads (`js-yaml@4.1.0`) aside and copies it in before `check-docs.sh`; a first try with `npm install js-yaml` at the root installed the whole workspace, and with Eleventy present `check-docs` built the site, which lacked the pages workflow's `changelog.md`.
- **Rule:** see the Rules table (release-ci): a check that runs a script reading a package names it in the workflow that runs the check.

### Re-measuring asked for numbers already measured, instead of telling their story (measure)

- **Area:** measure
- **Seen:** after the Performance page's rewrite, a benchmark review proposed measuring again the GPU step, the folder open on a cold cache, RollSense on 2,500 photos and the RAW develop before v0.14.4, and the summary passed the list to the owner as a release task.
- **Why:** each number was treated as a claim to defend to the millisecond. Every measurement is relative (a phone new and after a month differs; so does this laptop), and the project measures to guard against regressions, not for a perfect figure.
- **Fix:** the page uses the results of 2026-11-20 and 2026-11-21 as they are, rounded and told relatively; where two values of one measure disagree, one is shown and the other folded or kept on the Wiki.
- **Rule:** see the Rules table (measure): measure again only when the code changed or a regression is suspected; the website tells the story.

### Empty links on three pages: an include did not see the layout's paths (website)

- **Area:** checks
- **Seen:** the UI audit of the Performance page found the phone menu inside the chapter list with `href=""` (Features, Performance, Manual) on the Performance page, the manual and the story, and the closing download block's macOS and Windows buttons empty on Features and Performance; both added in the five experts' fixes, the same day, and every check passed. It also found the table labels of the Performance page reading `{{ t[title_key] | escape }}` verbatim.
- **Why:** `path_*`, `mac` and `win` are assigned in the layout or in `home.html`; an include called from a page body (`chapter-list.html`, `final-download.html`) does not see them, and Liquid prints a missing variable as nothing. A `{{ }}` written inside a filter's string argument is plain text, never filled.
- **Fix:** each include assigns what it reads (`nav-links.html` its paths, `final-download.html` includes `release-assets.html`); the table's opening tag is captured first, then passed to `replace`.
- **Rule:** see the Rules table (checks): an include assigns what it reads; `check-site-i18n --build` now fails on an empty link, on template text left in a page and on a lazy picture inside a `<details>`.

### CI red on Linux and Windows for a `cfg` placeholder the Mac never linted (release-ci)

- **Area:** release-ci
- **Seen:** after pushing ADR-0060, clippy failed on Linux and Windows: "used `unwrap_or_else()` on `None` value" at `raw.rs:349`; the pre-push hook passed, since it lints macOS only.
- **Why:** `#[cfg(not(macos))] let child = None;` then a shared `child.unwrap_or_else(...)`: on the other systems the value is a constant `None`. Clippy for another target needs that target's C toolchain here (`tract-linalg`), so it cannot run on this Mac.
- **Fix:** each system its own statement (`let image = raw_child::decode(..).unwrap_or_else(in_process)` on macOS, `let image = in_process()` elsewhere).
- **Rule:** see the Rules table (release-ci): a whole statement per system, and `gh run list` after the push.

## 2026-11-20

### macOS's RAW develop kept 120 MB a photo that nothing in process gave back (measure)

- **Area:** measure
- **Seen:** the Prague trip's export at 3.62 GB against 2 GB; RSS alone looked bounded (it levels off once macOS compresses), the footprint did not: one RW2 developed 40 times reached 6.44 GB.
- **Why:** `ImageIO`'s RAW develop keeps memory for the life of the process; turning its cache off, removing its cache per index and an autorelease pool changed nothing. A child per develop would have thrown away the warm pipeline too (the first develop 600 ms, the next 375).
- **Fix:** one child serving develops in turn, replaced after twelve or when idle (ADR-0060); the trip's summed footprint 6.14 → 3.46 GB, pixels byte-identical. Replacing it after four cost 11.6 % on a RAW export, which the whole trip hid in its spread: a cost on a small part of a run is measured on that part alone. Two supervisors caught on the way: the fallback must not re-run a file that crashed the system's develop in process, and bytes left by one answer must not fail the next file.
- **Rule:** see the Rules table (measure): the footprint of every process summed, many repeats of one input, a framework that keeps memory moved to a child. Kept by: `os_decode_child`, `nfr_004_*`.

### The monthly comparison read October's log, and the log did not reproduce (measure)

- **Area:** measure
- **Seen:** the November run compared today's numbers with the files of 2026-10-23 and 2026-11-04; chasing the trip's export memory (3.62 GB against 1.24 GB), the very commit that wrote 1.24 GB gave 2.49 GB when built and run again the same day.
- **Why:** the machine changed under the log (macOS updated; RAW then decoded by the system; swap nearly full), so an old file mixes the code's change with the machine's. DOCS_GUIDE already says a comparison with an earlier Fotollection is measured on that version built from its tag, never taken from an old log; the monthly run did not.
- **Rule:** the monthly run builds the baseline's commit (v0.1 and the last release) beside today's and runs both on the same files, the same hour; a regression is called only on that pair. Kept by: no machine check yet (ROADMAP, Every month, performance).

### The gallery's photos 8 px under the toolbar, 16 px from the sides (UI)

- **Area:** ui-layout
- **Seen:** the first row of thumbnails sat closer to the toolbar than to the column's edge (owner, 2026-11-20, a screenshot).
- **Why:** the grid's scroll box had 8 px all round, and each row added its own 8 px on the left only, so the sides got 16 px and the top 8.
- **Rule:** an inset is measured from what shows, on every side: when a row adds a gap on one side, the box adds it on the others. Kept by: no machine check yet.

### A broken colon fixed by half: U+FFFD on every line of the Japanese README (docs)

- **Area:** docs, checks
- **Seen:** GitHub showed a replacement character (U+FFFD) after every bold label of README.ja.md's features (owner, 2026-11-20, a screenshot).
- **Why:** the full-width colon "：" had been stored as mojibake, three characters (U+00EF, U+00BC and an invisible U+009A); replacing the two visible ones left the invisible one, and no check read for it.
- **Rule:** a text fix is checked by code point, never by eye; `check-docs.sh` fails on mojibake, U+FFFD and invisible control characters in the READMEs, docs, the site's words and the app's locales, shown failing on the broken file first.

### Two controls 6 px apart read as one: the home time's toggle and its place (FR-145, UI)

- **Area:** ui-layout
- **Seen:** in Settings › General, *Home time*'s toggle and the place picker under it sat 6 px apart (owner, 2026-11-20: "where is the style rule? why are these two lines so close?").
- **Why:** both were children of one `Field`, which spaces label, control, options and hint 6 px apart; the table had no row for a second full control under the first, so the rule passed as written.
- **Rule:** two 32 px controls one under the other are two rows 12 px apart (`Stack`), the second in a `Collapse` when a toggle opens it; the lego table now says so. Kept by: no machine check yet (UI-LAYOUT measure by eye).

### Ten folders pressed in turn, one read: the UI kept a queue it did not have (FR-141, FR-015)

- **Area:** state-cache, rust-concurrency
- **Seen:** asked "what if a user presses RollSense in ten folders, one after another?", the code showed folder 2 was never read: `analyze_sorting` returned the running job's id while folder 1 read, the hook stored it as its own, and its hand-on (`jobId !== own`) never fired; the stop shown in folder 2 stopped folder 1. Reading folders in turn would also have wiped folder 1's duplicates (`set_duplicates` cleared the whole library), and `analyze_sorting` held its lock while taking the library's and the jobs'.
- **Why:** the second call answered with another task's id, so the request was lost without a word, and the UI tried to keep a queue in a component's effect, which forgets every folder but the one on screen. The duplicates were written as if one pass covered the whole library.
- **Rule:** a queue lives in Rust (`sorting::queue::SortQueue`, by folder paths, deduplicated) with one worker taking each lock alone, never across the pixels' work; the UI only shows it (`sorting-queue-changed`). A command never answers a request with another task's id. A pass over part of the library replaces only that part's results (`set_duplicates_in`). Kept by `fr_141_ten_folders_asked_in_turn_are_all_read`, `fr_141_a_folder_asked_while_another_reads_is_read_next`, `fr_015_two_folders_proven_in_turn_keep_their_duplicates`, each failing on the old code first.

### Five prints of one tram, and a postcard that called it a funicular (FR-135, website)

- **Area:** docs, checks
- **Seen:** every finished print on the English and Vietnamese landing pages showed a tram (the hero card and the Lumix frame the same night tram), and the second postcard read "Love from the funicular." on a red tram (owner, 2026-11-20: "so many Prague photos and only the tram").
- **Why:** each place's photo was picked on its own across sessions, never against the page as a whole; the postcard's words were written for the funicular photo and stayed when the photo changed. Every test checked layout, text size and baselines, none what the pictures show.
- **Rule:** each place on the landing page shows its own photo and subject (`results.py --check`, run first by `build.sh`); a postcard's words are written next to the photo they describe (`demo.rs`) and read against it after any change of photo; the screenshots README lists which photo shows where.

### Every photo asked the same question: the source was known and unused (FR-141)

- **Area:** measure, spec-request
- **Seen:** people photos from a compact that prints the date stayed under *Other*, the *screen* prompts taking up to 0.43 of their probability; screenshots were weighed against scenery (owner, 2026-11-20: "not every photo should go through the softmax; split the metadata first").
- **Why:** ADR-0054 read the source from the metadata before the pixels, 99.6 % right, but the subjects ignored it: one softmax over every subject for every file.
- **Rule:** a model's choices follow what the metadata already knows (ADR-0059): a camera's photo is never a screenshot, a screenshot never scenery, each route measured with its own bar, a misread source guarded. A selection rule's margin must exceed its noise: at n = 200 one standard error is about 2.2 points, so a candidate is judged on the photos it names beyond the current one (≥ 75 % right on ≥ 30), and a release on a blind random sample.

## 2026-11-19

### "The model is not smart": the labels were too few, not the model (FR-141)

- **Area:** measure, spec-request
- **Seen:** RollSense put 66 of the owner's trip photos under *Not recognised*: trams, the metro, a funicular, Halloween lanterns (owner, 2026-11-19: "the model is not that smart yet").
- **Why:** TinyCLIP could only choose among nine subjects written for a phone's roll; a photo near none of them stayed under the bar, and *scenery* took 594 of 759 photos as a catch-all. The subjects had been measured on the phone sample only (mostly screenshots), never on a trip roll.
- **Rule:** a zero-shot label set is measured on each kind of roll it will meet (a phone's and a camera's trip), counting the share left unnamed and the catch-all's share, not only precision; a subject is added by the written rule (fewest *Other*, ≤ 2 points lost on the other set, ≥ 85 % right each) and a label's "misses" are looked at before it is dropped (the metro read as a vehicle, tagged as a building). The group of the unnamed is called *Other*, never "not recognised".

### A reset button hung below its field, and no scene opened the tab that showed it (FR-005, UI)

- **Area:** ui-layout, checks
- **Seen:** in the Places card, each red ↺ sat 12 px below its text field, centred on the field and its count line together (owner, 2026-11-19: "I thought the style rule checked this elementary fault"); every row had a reset, disabled and pink when nothing was renamed.
- **Why:** no rule measured a button against the field beside it, and no scene of the measure opened the gallery panel's Print tab, where the card lives; a first detector found nothing because the button's hint wrapper (`inline-flex`, computed `flex` in a flex row) looked like the row.
- **Rule:** a row's button is centred on its field (UI-LAYOUT-025, which climbs a wrapper that holds the button alone); every tab of every panel has a scene with its folded cards opened; a detector is proven on the old code first (it found the 12 px before the fix, nothing after).

### The right column listed every folder's cameras while one folder was shown (FR-030, FR-005)

- **Area:** state-cache
- **Seen:** with the iPhone folder chosen, *Camera clocks* listed the Panasonic, Canon, Sony and Fujifilm bodies of the other folders (owner, 2026-11-19, a screenshot); *Places* and the stamps' *Reset* counted the whole library too.
- **Why:** `list_cameras`, `list_places` and `reset_photo_stamps` took no scope: written when the app showed one folder, they stayed library-wide after FR-056 added folder tabs, while colour and export moved to the view's filter.
- **Rule:** every command that feeds a mode's right column takes `folders` (empty is the Workspace) and the panel passes the sidebar's choice; a dialog about one photo (the clock match) may take every folder, and says so.

### A calendar of toggle days is a group, not an ARIA grid (UI)

- **Area:** ui-blocks, checks
- **Seen:** the first `CalendarMonth` (FR-141 C1, 2026-11-19) gave its days `role="grid"` and `gridcell` buttons with `aria-pressed`; axe failed every day twice: a gridcell needs a `row` parent, and a gridcell may not carry `aria-pressed`. The measure's picture then looked unchanged after each fix: `shoot.mjs` already wrote `measure-rollsense.png` from another view, so the new one was overwritten.
- **Why:** an ARIA grid is a table to move through, not a set of switches; and two views of one run shared a file name.
- **Rule:** days that switch on and off are toggle buttons (`aria-pressed`) in a `role="group"` named by the month, with arrow keys handled by the block; today is `aria-current="date"`. Every `measure-*.png` a run writes has its own name (`grep` the name before adding a shot).

### Static shots passed, the first click jumped: the calendar, the column's foot and the grid (FR-141, UI)

- **Area:** ui-layout, checks
- **Seen:** the owner ticked a day in RollSense's new calendar (2026-11-19): four action buttons appeared in the column's foot and covered the calendar, the column drifted while the reading pass filled the cards above it, and the grid scrolled by itself; an independent UI/UX review traced each one.
- **Why:** three faults of the kind "nothing jumps" forbids, none seen by the checks: the actions were mounted only once something was picked, so the foot grew by 176 px and took the scroll area's room; each `sortingRead` reloaded the cards above the calendar, so it moved down; the grid's headers came after its photos and the scroll effect followed the selected photo's *row*, which the headers moved. The style audit measured still screenshots only; no scene clicked the new control. The busiest days were also shaded in the same violet as a ticked day.
- **Rule:** a bar or foot that holds actions is always there, its actions disabled until there is something to act on (`SubToolbar`); a scroll area keeps what the user looks at when content above it changes (`useScrollAnchor` in `SidePanel`); a grid draws its headers with its photos and scrolls only when the selected photo changes; only a switched-on control wears the accent. Every new control is clicked in a scene that asserts nothing moved (UI-STABLE-003, the style-audit skill §4).

### A progress bar stuck at 1/16: counted photos the task never ticked (FR-141)

- **Area:** state-cache
- **Seen:** the new *Checking duplicates* notice stayed at 1/16 after RollSense had finished, and its ✕ did nothing (owner, 2026-11-19).
- **Why:** the total counted every photo of the candidate pairs, but a pair can reach a photo of another folder, which the pass's scope does not hold; those were skipped before their tick, so `done` never reached `total`, the notice never hid, and the stop had no running job to end.
- **Rule:** a task's total is the items it will tick, filtered first; every item is ticked on every path (skipped, failed, cancelled), so a progress always ends.

### Two time-zone crates went to CI unchecked, and CI failed twice (FR-145)

- **Area:** release-ci, decode-third-party
- **Seen:** CI on `dde7ea36` failed twice: `cargo deny check advisories` refused `chrono-tz` (RUSTSEC-2026-0555, unmaintained, no safe upgrade), and Windows' `cargo test -p fotollection-core --lib` died with `STATUS_ACCESS_VIOLATION` just after the new `fr_141`/`fr_145` tests began, naming no test; Linux passed.
- **Why:** `chrono-tz` and `iana-time-zone` were added with only the offline `cargo deny check licenses bans sources` of the pre-push hook, never `advisories`, and pushed before Windows had run them. Our code has no `unsafe`; `iana-time-zone` reads the zone on Windows through WinRT (COM), called from parallel test threads by `time_base::system_zone`: the likely fault.
- **Fix:** both replaced by `jiff` 0.2.38 (Unlicense OR MIT) with `tzdb-bundle-always`: its own IANA copy on every system, the system's zone name from `/etc/localtime` or `GetDynamicTimeZoneInformation` (plain Win32, cached behind a lock); the core's own `time_base::Zone` wraps it. The pre-push hook runs `cargo deny check advisories licenses bans sources` when a manifest changes.
- **Rule:** a new crate passes `cargo deny check advisories` before its first commit, and one that calls the OS is read for its Windows path first; prefer a crate whose data is bundled and the same on every system.

### RollSense read the camera's raw clock, not the corrected time (FR-030, FR-141)

- **Area:** state-cache
- **Seen:** a code survey for the calendar found that `roll()`, `SortIndex` and the trips' `member_day` each read `manual_date` or the raw `capture`, so a camera clock corrected in FR-030 left its photos on the wrong day, month, event and trip; `set_clock` did not reset RollSense's caches either.
- **Why:** ADR-0027 names one time, `effective(i)`, but each RollSense stage wrote its own "date set by hand, else the camera's time" and skipped the offset; the caches built from it had no owner for clock changes.
- **Fix:** all three read `effective(i)`; `set_clock` and `restore_clock` reset `roll` and `sort_index`. `fr_030_a_clock_correction_moves_a_photo_to_its_true_year_and_day` failed on the old code (2022 against 2023).
- **Rule:** a photo's time is read only through `effective(i)`; a cache built from a value is reset wherever that value changes.

### The app's words read as spoken stories, and ⌘ showed on Windows (FR-020)

- **Area:** text-i18n
- **Seen:** the owner found many hints and notes "told like a story": "Nothing is downloaded until you choose", "as film cameras did", "ready to come back", "for good", "RAW coming soon" long after RAW shipped. One expert per language (en, vi, hu, de, ja, ko, and cs for the website) found about 200 such English strings, terms with two names (ticked and selected, give and apply), and ⌘Z written into strings that Windows shows.
- **Why:** each feature wrote its own hint in the voice of the moment, with no written rule for the interface's register (the website had one since 2026-11-15) and nothing that checked it; translations copied the English story, and the shortcut was typed instead of passed.
- **Fix:** every locale rewritten to one register (LOCALIZATION §3 rule 11), `{{mod}}` an i18next default variable, four unused keys removed, the Czech website to *vy*; `check-i18n` refuses the banned English phrases.
- **Rule:** a new string is a label or one present-tense sentence about what the control does; a shortcut is `{{mod}}`.

## 2026-11-18

### An autumn trip read "not sure" (FR-141)

- **Area:** measure
- **Seen:** the owner's 196 photos of an autumn trip: 149 "not sure"; green and yellow trees named scenery, red maples and streets with walkers not.
- **Why:** each label was the mean of its prompts, and scenery's (landscape, city street, sea, mountains) is near none of them, nor any autumn tree; with people a label of its own, a street with walkers split between the two near 0.5, under the 0.6 bar. The 200 labelled photos, tuned on, held 19 scenery and no trip. The model saw rightly: its top guess was scenery or people for 168 of the 196.
- **Fix:** the 47 subject prompts kept apart (forest, trees, autumn foliage, temple, park…), a softmax over all of them summed per label (the 12 source prompts apart); three cuts averaged; the bar at 0.5, people beside the subject at 0.35. 93.6 % right and 86 % named on the labels (95.3 and 75 before), 0 "not sure" on the trip.
- **Rule:** a label set is tried on the kinds of photo users bring, not only the roll it was tuned on; a broad label keeps its kinds apart.

### RollSense's column turned salmon and teal in light (FR-141)

- **Area:** ui-blocks
- **Seen:** the owner called the light RollSense column "a disaster": the chosen row salmon, each violet card standing on a teal-grey lip, the check boxes' borders faint (2.72:1), the disabled red resets pink.
- **Why:** `--accent` was `color-mix(in oklch, violet 22%, cream)`: hues 292 and 88 mix the short way round, through red. `.theme-sense` changed the accent but not `--shade`, which every lip and shadow mixes with, so they stayed teal. The violet coat on every head made it worse.
- **Fix:** literal violet tokens, a violet `--shade`, `--lift` and `--sink` in light and a hueless white card face, `--input` at 3.7:1; violet only on small solid things (an icon key per card), heads neutral; the reset shows once its card has a tick.
- **Rule:** a theme's colour is a literal value, never a mix of far hues; a theme that changes the accent changes the shade too.

### A ticked row nested a checkbox inside its button (FR-141)

- **Area:** ui-blocks
- **Seen:** UI-A11Y-002 on RollSense's panel, axe *nested-interactive* on every facet row, once the measure reached the panel again.
- **Why:** `CheckRow` is a button with `role="checkbox"` and drew Radix's `Checkbox` inside; `tabIndex={-1}` and `aria-hidden` do not stop assistive technology from finding the inner control.
- **Fix:** the row draws the box as a plain `span` with the checkbox's look.
- **Rule:** a row that is the control draws its check box as a picture.

### A folded group pulled the next one 8 px over it (FR-141)

- **Area:** ui-blocks
- **Seen:** RollSense's panel, its years folded in the *When* card: UI-LAYOUT-002 found each year's row overlapping the next by 8 px; Presets & LUTs' closed groups had the same fault, never measured folded.
- **Why:** a folded `Collapse` gives back the gap of the stack it sits in, `margin-top: calc(-1 * var(--stack-gap))`; inside `GroupRows` it read the card's 12 px, though `GroupRows` is a plain block whose rows are 4 px apart.
- **Fix:** `GroupRows` sets `--stack-gap: 0px` for what it holds.
- **Rule:** a block that is not a stack resets what its folds read from the stack around it, and a list of folds is measured with some folded.

## 2026-11-17

### Two bank transfers hashed one bit apart (FR-015)

- **Area:** measure
- **Seen:** on the owner's labelled pairs, the 64-bit dHash put two different bank-transfer screenshots (other amounts, other names) one bit apart, and called 25 of 104 sampled pairs within 7 bits duplicates that were two shots or two screens.
- **Why:** a 9 × 8 grey reduction keeps an app's layout and drops its text; two screens of one app, or two frames of one moment, share it.
- **Fix:** the hash only proposes; each pair is proven on a 128-cell grid, the second picture's grey fitted to the first by a line, the largest mean residual of an 8 × 8 block at most 13 levels. On the same labels: 19 of 19 different pairs refused, 20 of 20 accepted pairs one picture (`sorting/dupes.rs`).
- **Rule:** a cheap similarity proposes and the pixels prove, before a photo is hidden or offered for deletion; measure it on labels, the screens of one app among them.

## 2026-11-16

### Two font readers drew the same glyph 3 units apart, and one rounded what the other kept (FR-134)

- **Area:** decode-third-party, checks
- **Seen:** moving from `ttf-parser` to `skrifa`, `text_parity` showed whole Nanum Pen and Arial glyphs a few font units to the right, coverage off by up to 115 levels, and Inter at 600 and 800 off by 30 levels; every metric and advance agreed.
- **Why:** `skrifa` loads a glyph as FreeType does: it moves every point so the outline starts at the left side bearing of `hmtx` (the origin phantom point, varied by `gvar`), where `ttf-parser` kept the glyph's own coordinates; and in font units its FreeType path rounds `gvar` deltas to whole units, where `ttf-parser` kept them in f32. Read in their source once the outlines were printed side by side.
- **Fix:** outlines drawn with the HarfBuzz path style (f32, deltas whole) and the shift taken back from `AdjustedMetrics::lsb`, which is that phantom point; every glyph of ten faces then identical but Inter between masters, at most one level (16.16 against f32 interpolation), held by `fr_134_text_renders_as_before`.
- **Rule:** before swapping a library that draws, record what the old one drew at the level everything is built from (glyphs, not pages), compare the new one against it, and read the new library's source for each difference until it is explained.

### A damaged font could ask for a glyph of any size (FR-134)

- **Area:** decode-third-party
- **Seen:** `font_mutate` was killed by the system in its first minute: out of memory.
- **Why:** a mutated `glyf` claimed huge bounds and the rasterizer holds a glyph's whole coverage, 4 bytes a pixel; `ab_glyph` did the same, no test had tried.
- **Fix:** no glyph larger than a print is drawn (8,192 px a side, 16 Mpx); 123,530 mutated fonts then 0 panics, 0 hangs; a user font is read whole when it is added.
- **Rule:** every parser of a file a user gives is mutation-tested for memory and time as well as panics, and what it allocates from the file's numbers is bounded.

## 2026-11-15

### A phone crop showed a card its caption never mentions (website, FR-135)

- **Area:** ui-layout, spec-request
- **Seen:** on a phone, Simple mode's picture showed the print size card, under a caption about the photo as it prints with Keep and Drop; the Collage, sheet preview, Settings and develop view crops missed their captions the same way.
- **Why:** each crop's place was picked where the window had the most legible text, a panel, and checked only for the size of its letters, never against the words beside it.
- **Fix:** every crop read against its caption (the carousel's title and text, the Features page's `show_*` line) and placed on what they name: the photo with its looks strip and Drop and Keep, the left column of the develop view, the Settings sections, the chosen sheet, the sheet itself.
- **Rule:** a crop of a picture shows what its caption says; read the caption first, then place the crop, then check its letters.

### A removed heading broke a link only CI checked (docs)

- **Area:** docs, checks
- **Seen:** the roadmap by quarter removed `## Phase 1 — MVP`; RELEASE.md still linked `ROADMAP.md#phase-1--mvp`, `check-docs.sh` passed, and the `docs` workflow failed after the push.
- **Why:** the local link check read only the file of a link, never its anchor; CI's lychee reads both.
- **Fix:** the link pointed at the roadmap's quarter; `check-docs.sh` now checks anchors too (GitHub's heading slugs and explicit ids), shown failing on the old line first.
- **Rule:** a heading renamed or removed is grepped as its anchor in every doc, and the local check reads what CI reads.

### A short manual's new letters were caught only at the push (check-i18n)

- **Area:** checks, text-i18n
- **Seen:** the Japanese short manual gained 背 and 旗 (the welcome's backdrop and flags) in a docs commit; the bundled Japanese face lacked them, and the push stopped on `check-i18n` four commits later.
- **Why:** `check-i18n` reads `site/_includes/manual-short-<code>.md` as well as the locales, but it runs with the UI lint, which a docs commit does not run and the pre-push hook ran only when `ui/` changed; this push caught it because it changed `ui/` too.
- **Fix:** the face recut (`scripts/cjk-font.sh ja`); the pre-push hook and CI's `ci` workflow run the UI lint when a short manual changes as well.
- **Rule:** after editing a Japanese or Korean text, the UI's or the manual's, run `npm run lint`; a gate runs on every path its check reads.

### A released version's CHANGELOG section was edited twice in one day (docs)

- **Area:** docs, checks
- **Seen:** a line meant for `[Unreleased]` was written into v0.14.2's section, which had shipped that morning; earlier the same day a `sed` across the file had changed a size in the same section.
- **Why:** the edit looked for the line by its words, and the words were in the released section too; nothing checks that a released section stays as it shipped.
- **Fix:** the line restored in the commit that changed it (not yet pushed); `check-docs-with-code.sh` now fails when a commit, or the working tree, changes anything from the first `## [X.Y.Z]` heading on, a release only adding its section above.
- **Rule:** new CHANGELOG lines go under `[Unreleased]`, found by that heading, never by words that may also be in a released section.

### The screenshots' build deleted the photo set it was given (site/screenshots/build.sh)

- **Area:** resources-tooling
- **Seen:** `build.sh` stopped at once with "demo set (en): 0 photos", and the folder of gathered English photos was gone.
- **Why:** `DEMO_DIRS_EN` pointed at `<work-dir>/demo-src-en`, the folder `build.sh` empties and fills for each language; it emptied its own source before reading it.
- **Fix:** the photos gathered again from their originals into a new work folder; `build.sh` now refuses a `DEMO_DIRS_<LANG>` that is its own `demo-src-<lang>`.
- **Rule:** a script's input never lives in the folder the script clears; point it at the originals.

### The language menu's flags appeared after the menu opened (website)

- **Area:** ui-layout, checks
- **Seen:** on the website, a click on the language button opened the menu with empty spaces where the flags go; they came a moment later, and the menu seemed to jolt.
- **Why:** each flag was an `<img loading="lazy">` inside a closed popover; a browser loads a lazy picture only once it is shown, so the requests started when the menu opened.
- **Fix:** the flags are written into the page at build (`inline_flag`, about 1.5 KB gzipped), nothing left to fetch; the button shows the current flag on a wide screen.
- **Rule:** a picture inside a popover, a menu or anything closed is inlined or loaded with the page, never lazy; `check-site-i18n` refuses `loading="lazy"` after a popover's line.

### A file named in the wrong case was left out of its commit (FR-137)

- **Area:** resources-tooling, checks
- **Seen:** the FR-137 commit held the Collage panel's tabs but not the line in `ui/src/app.tsx` that passes the chosen photo; the change stayed in the working tree and surfaced only when a later rebase refused to start.
- **Why:** the file is tracked as `app.tsx`; `git add ui/src/App.tsx` on macOS (a case-insensitive disk) found it on disk but matched no tracked path, staged nothing, and said nothing.
- **Fix:** the line folded into its commit before the push; the pre-push hook now refuses to push while a tracked file is changed but not committed.
- **Rule:** stage the paths as `git status` prints them, and read the commit's `--stat` before moving on.

### The landing page said "Straight from the app" and opened on a clipped phrase, after being asked many times for a polite tone (website, FR-135)

- **Area:** text-i18n, checks
- **Seen:** the new results section read "Xuất thẳng từ app." and "Không phải ảnh dựng: …" (in every language: "Straight from the app.", "Not mock-ups: …"), its captions phrases without a verb; the owner had asked for polite, neutral wording several times.
- **Why:** the words were written fast in nine languages and checked only for keys and placeholders, never for register; the rule lived in conversation and memory, not in a check.
- **Fix:** every headline names Fotollection ("Bản in hoàn chỉnh từ Fotollection."), every lead and caption is a full, calm sentence; `scripts/check-site-i18n.mjs` now fails on an informal word in a headline (`scripts/site-register.json`, per language: app, App, アプリ, 앱…, names such as VNLF App Explorer and AppImage aside) and on a lead or caption that opens with a short phrase before a colon.
- **Rule:** website words are polite and neutral: the product by its name, never "the app", in a headline; each line one complete sentence, short but never clipped.

### A zoomed crop in a carousel frame showed its middle, giant (website, FR-133)

- **Area:** ui-layout, checks
- **Seen:** the Korean page's AddAssist slide showed a few huge words of the address card; the owner asked whether a carousel was broken.
- **Why:** the slide was shot as a zoomed crop of the card, 1600 × 3909, while every carousel frame is the whole window at 1600 × 1000; the frame cut the middle out. The images were only looked at alone, never in the page. The estimate crop was also 2 px off, rounded.
- **Fix:** the slide is the whole window with the card beside the filled address; the estimate crop's height is a multiple of 5 px, so 16:10 is exact; `check-site-i18n` fails when a carousel picture is not 1600 × 1000.
- **Rule:** a picture is checked in the frame that shows it, on the built page; a carousel picture is the whole window at the carousel's size.

### A new crate of ours failed CI's licence check after the push (FR-133)

- **Area:** release-ci, checks
- **Seen:** CI's `security` job refused `fotollection-addassistdata`: `GPL-3.0-only` is not explicitly allowed.
- **Why:** each workspace crate has its own exception in `deny.toml`; the AddAssist data crate was added without one, and cargo deny ran only in CI.
- **Fix:** its exception, like `fotollection-geodata`'s; the pre-push hook runs `cargo deny check licenses bans sources` when a `Cargo.toml`, `Cargo.lock` or `deny.toml` changes.
- **Rule:** a new crate of ours gets its `deny.toml` exception in the same commit; the licence check runs before the push.

### A rule read without its proviso emptied half the card (FR-130, FR-132)

- **Area:** print-post, spec-request
- **Seen:** after the Japan Post review the message was kept to one line under the photo, cut mid-word, while the address side's right half stood empty; the owner asked why.
- **Why:** §23(4) was read as "the message in the lower half" and its ただし書 ("unless clearly distinguishable from the address and code") was left out, so a flexible rule became a wall; the first reviewer's mention of the proviso was not followed up.
- **Fix:** the rule read in full from the 約款 itself; a framed, ruled 通信欄 / 통신란 in the writing half's free space, 5 mm clear of the address, a message that fits one line still under the photo, a card too full keeping it there with the warning (`fr_130_a_long_message_goes_to_the_cards_message_box`).
- **Rule:** read a rule in full from its source, provisos included, before it constrains a layout; where it allows a choice, give the user the room and keep the rule's purpose.

### A new card reused the old card's fit check and one sender for every country (FR-130, FR-132, FR-133)

- **Area:** print-post, state-cache
- **Seen:** an independent QA review found the cut warning of a はがき measuring the European address left in the record, a Korean sender printed on a はがき after the card was switched, and a typed code AddAssist could not look up thrown away.
- **Why:** the Japanese and Korean layouts were added beside the European one, but the warning, the sender and the code kept paths written for one card and one country.
- **Fix:** `postcard_fit` draws the Japanese or Korean card itself and reads what it left out; `senders` keeps one record a country; a full code is saved as typed whatever the lookup finds (tests `fr_130_the_cut_warning_reads_the_card_that_prints`, `fr_130_a_korean_sender_never_prints_on_a_hagaki`).
- **Rule:** a new format of an existing feature walks every path the old one feeds (its warnings, its saved records, its inputs), not only its drawing.

### The chosen board broke Japan Post's rules (FR-130)

- **Area:** print-post, spec-request
- **Seen:** two independent reviewers playing Japan Post and Korea Post staff, given only the docs and the renders, found what the board itself got wrong: the sender inside Japan's 35 × 70 mm postmark zone, a typed code printed without its boxes, board B's message in the upper half (a letter's rate), the address 6 mm under the boxes (10 asked), text in Korea's blank machine band, the code boxes 5 mm from Korea's right edge (20 asked), a square card below Korea's minimum size.
- **Why:** the board was drawn and chosen for its look, from the rules as remembered, and then copied faithfully; nobody checked the board itself against the posts' dimensioned figures (別記1's box positions were even written off as "illustrations").
- **Fix:** the posts' figures win where they differ, the board's style kept; each rule has its test (`fr_130_nothing_but_the_stamp_in_the_postmark_zone` and its siblings, Korea's in FR-132).
- **Rule:** before a layout that passes through a service is chosen, its board is checked against that service's dimensioned documents, part by part; a reviewer who knows only the rules reads the render before the owner does.

### A formatter the project does not use rewrote three files (FR-133)

- **Area:** resources-tooling
- **Seen:** `npx prettier --write` on three UI files downloaded Prettier and reformatted every line of them: 249 lines changed for a 40-line change.
- **Why:** the project has no Prettier (no config, not in `package.json`); `npx` fetched one rather than failing.
- **Fix:** the files restored from git and only the change applied again; the gates are `tsc -b` and `npm run lint` (oxlint, check-i18n, check-lego).
- **Rule:** run only the tools the project declares (its `package.json` scripts, `cargo fmt`); never `npx` a tool that is not installed, and read `git diff --stat` before a commit for lines the change did not mean to touch.

### A layout built from guessed numbers when the board had the real ones (FR-130, FR-132)

- **Area:** spec-request, print-post, checks
- **Seen:** the owner had chosen a style board in the morning, and the PRD said "as board A"; the evening's dev build looked nothing like it (「郵便はがき」 left of the boxes, the name centred, the sender's name inside its address), and the owner corrected detail after detail by hand.
- **Why:** the layout was written from the board's look, with round numbers chosen in the code (5 mm edges, the name at 54 mm), and no test compared a render with the board. Each fix moved one number by eye and left the rest guessed.
- **Fix:** the artboards measured in Chromium (each part's ink, 4 px a millimetre), the numbers copied into constants that name their artboard and pixels, and tests that measure each part's ink in a render against the board's within 1.5 mm (`fr_130_…_matches_board_a`, `…_board_b`, `…_matches_its_board`, `fr_132_…_matches_board_k1`), failing on the old code first.
- **Rule:** a layout that has a chosen board takes the board's numbers, measured, never estimated, and is tested part by part against them before the owner sees it.

### A word on a はがき was set in two hands (FR-130)

- **Area:** print-post, text-i18n
- **Seen:** a name typed in Vietnamese printed its plain letters in Klee One and its marked ones (ạ, ư) in Be Vietnam Pro, a handwriting face and a sans in one word; the owner caught it on the dev card.
- **Why:** the fallback was chosen per character: the first face that had the glyph won, and Klee One holds plain ASCII but not Vietnamese marks.
- **Fix:** `vertical::pick` sends every Latin character to Patrick Hand, the postcard's handwriting face, which has all of Vietnamese; Be Vietnam Pro left the core (`fr_130_latin_lines_break_between_words` also keeps words whole).
- **Rule:** a fallback face is chosen per script or per word, never per character, so a word keeps one hand; a test prints a marked word and checks one face drew it.

### A はがき printed the European card's address as its recipient (FR-130, FR-132)

- **Area:** spec-request, state-cache, print-post
- **Seen:** the owner switched a card typed in Europe's mode (a Debrecen address) to Japan: the はがき printed its last line, 4028 DEBRECEN, as the name, large, across the code boxes; back in Europe the address was there again.
- **Why:** the Japanese and Korean layouts read the free `address` as a fallback when no structured recipient was set, and one `recipient` field served both countries, so a Korean recipient replaced a Japanese one.
- **Fix:** each card format keeps its own record: `PostcardText.recipients`, one `Address` per country, beside the European `address`; `set_postcard_address(id, country, …)` sets one and keeps the rest; the layouts read only their own country's (`fr_130_a_european_address_never_becomes_the_recipient` fails on the old code).
- **Rule:** a new format of a thing the user types (a card, an export) keeps its own record; never fall back on another format's field, and never let one format's record overwrite another's.

### The はがき's printed code lost its hyphen: the face's cut had no － U+FF0D (FR-130)

- **Area:** text-i18n, print-post, checks
- **Seen:** the first render of a はがき printed the recipient's code as `２４８　００２４`, a gap where the hyphen should be.
- **Why:** the code turned ASCII marks into their full-width forms (`－` U+FF0D), but Klee One was cut to what Shift_JIS encodes, and Python's `shift_jis` maps JIS's minus to U+2212, not U+FF0D: the glyph was not in the cut, so it drew nothing, and no test asked.
- **Fix:** only digits and letters go full-width; the code's hyphen is U+2212; `fr_130_every_character_printed_is_in_the_face` checks every character the layout makes (a typed line with marks, the code, 様, 切手) against the cut, and fails on the old code.
- **Rule:** a face cut to a character set is tested against every character the layout itself produces (its conversions, its fixed words), not only what the user types.

### A Japanese face drawn at "em" pixels came out smaller and below its cell (FR-130)

- **Area:** text-i18n, decode-third-party, print-post
- **Seen:** the test that keeps the はがき's strokes printable measured 0.19 mm for Klee One SemiBold where Pillow, at the same size, measured 0.27 mm; and a kanji's ink reached below the cell it was set in.
- **Why:** `ab_glyph`'s `PxScale` is the line's height (ascent to descent), not the em: Klee One's line is 1.448 em (hhea 1160 / −288), so every glyph came out at 69 % of the size asked. The baseline was then put at the line's ascent (1.16 em), below the em box's top (the typographic ascender, 0.88 em), so the glyph sat 0.28 em low.
- **Fix:** `VerticalFace::scale` turns an em into ab_glyph's scale (`em × height ÷ units per em`) and the baseline is the em box's (`OS/2` typographic ascender, read with `ttf-parser`). `fr_130_a_character_fills_its_cell_and_stays_in_it` fails on the old code (ink to row 125 of a 100 px cell); the stroke test now passes at 0.27 mm.
- **Rule:** before trusting a font library's size, render one glyph at a known size and compare it with another renderer (Pillow, the browser); a face's em and its line height are not the same, least of all in a CJK face.

### Approved pictures no pass compared stayed in the repo for a week (UI-VISUAL-001)

- **Area:** ui-layout, checks
- **Seen:** making the light lips teal, the Vietnamese dark pass in Chromium differed by up to 14 % on the old CSS as well: its 11 approved pictures dated from 2026-11-08, and the same day's one-off passes had written 24 new ones (`chromium-en-dark-*`, `chromium-vi-light-*`) into the folder unasked.
- **Why:** `baseline()` writes a picture whenever none exists, and the passes allowed one were every English or Vietnamese pass, whatever the engine or theme. The matrix runs Vietnamese dark in WebKit since then, so the Chromium ones were compared by nothing and went stale unseen; any one-off check wrote more.
- **Fix:** only the matrix's two corners have approved pictures (`BASELINE_PASSES`); every run fails on a tracked picture no pass compares (UI-VISUAL-002), shown failing on the 11 stale ones before they were removed.
- **Rule:** a check's reference data is listed by the passes that use it, and a reference nothing reads fails the check, so it is removed instead of rotting.

### A row scrolled half out of its list "overlapped" the button under the list (UI-LAYOUT-002, FR-128)

- **Area:** ui-layout, checks
- **Seen:** the Korean pass of `MEASURE=1` failed in the Pro panel: the look *흑백, 빨강 필터* overlapped *내보내기 설정 바꾸기* by 2 px. Shortening the name changed nothing; the screenshot showed the row cut by the list's lower edge, nothing on top of anything.
- **Why:** the overlap check kept a control when its centre was inside every box that clips it, then compared its whole box, the part the list hides included. Korean's shorter lines left a row straddling the list's edge, by chance, where English never did.
- **Fix:** each control's box is cut by every box that clips it before two are compared (`checks.mjs`, `shown`); the Korean pass and English pass, and the real overlaps still fail.
- **Rule:** a detector compares what shows, never a box's whole rect; a failure that survives the obvious fix gets its screenshot read before a second fix.

## 2026-11-13

### Every Japanese page named dm, Rossmann and CEWE in its notes (site, FR-021)

- **Area:** text-i18n, checks
- **Seen:** the Japanese home page showed Japan's convenience stores, but under the notes of every Japanese page, the subpages too, a fixed line said the photo services of dm and Rossmann are made by CEWE (the owner asked to check the subpages).
- **Why:** the line `t.fn_cewe` is printed by the layout on every page, outside the numbered notes, and the kiosk switch (`pg.kiosk`) was only taught to the home page's section.
- **Fix:** the layout prints it only where `pg.kiosk` is not `jp`; `check-site-i18n --build` now fails when a page shows the other branch's shops (their logos, notes or CEWE), shown failing on the old layout.
- **Rule:** a switch by language reaches every place the switched thing is said, the layout and every page, not only the section that prompted it; the build check reads every page of every language for it.

### The Ko-fi button lost its colour to a rule written for the download buttons (site, FR-021)

- **Area:** ui-blocks, checks
- **Seen:** the support card's *Buy me a coffee on Ko-fi* showed a dark cup on a dark button in the dark theme (owner).
- **Why:** the rule that turns the macOS button back to plain once the visitor's system is known was written as `html[data-os] .cta .button.primary`; the support card's buttons sit in a `.cta` too, so Ko-fi, a primary button, lost its brand face while its cup kept the brand-ink colour.
- **Fix:** the rule names only the download buttons, `:where(.button.primary[data-os])`, at a weight the leading button's rule still beats; Ko-fi is brown again in dark, green in light. (Since 2026-11-21 the site's brand is teal in both themes, so Ko-fi is teal in dark too.)
- **Rule:** a rule for one block names that block's own mark, never a shared class (`.cta`, `.button`); after it, every page that uses the shared class is looked at.

### The Vietnamese WebKit pass stopped on lazy pictures, with the Prague photos in the demo (UI check)

- **Area:** checks
- **Seen:** the release's `ui-check` with the new recording (35 photos, the owner's Prague set) stopped the Vietnamese WebKit pass at its 700 px stress view on a 30 s timeout, every time; the matrix's summary showed only the three English picture diffs, as the stop prints no `UI-` line.
- **Why:** `open()` waited for every `<img>` to be complete; the gallery's thumbnails are `loading="lazy"`, and WebKit never loads one out of view, so with more photos than a 700 px window shows the wait never ended (Chromium passed).
- **Fix:** `open()` waits for every picture that is complete or lazy and out of view; the pass then ran through and its baselines were approved.
- **Rule:** a harness waits for what the screen shows, never for the whole page; read a check's whole output, since a pass that stops early hides the checks after it.

### A new page on an old stylesheet hid the Apple logo (FR-021)

- **Area:** release-ci, checks
- **Seen:** right after the platform buttons were pushed, the owner's Mac showed the macOS button without its logo; the screenshots and the live CSS were right.
- **Why:** the stylesheet's link had no version, and GitHub Pages lets a browser keep it for ten minutes (`max-age=600`): the new HTML came with the old CSS, which painted the logo in the brand colour on the brand-coloured button.
- **Fix:** an Eleventy filter `bust` adds a hash of the file's content to every `/assets/css` and `/assets/js` link, so a changed file is a new address.
- **Rule:** an asset the page depends on is linked by its content's hash; judge a fault seen right after a deploy with a reload that skips the cache before changing code.

## 2026-11-12

### A bench scored only where it knew the answer, and missed a magenta sky (FR-112)

- **Area:** measure, image-colour, checks
- **Seen:** `highlights_bench` ranked a colour per 32 px tile (Local) level with the best and first in keeping two lamps apart; the A7 III's overcast sky between bare branches came out in magenta blotches two stops down.
- **Why:** the bench scored only pixels the truth had not clipped, and that sky had clipped in the truth too, so no score covered it. The colour at its edge came from brown branches, green under red, so the rebuilt green stayed under red.
- **Fix:** a *guess* column (the colour invented where no truth exists) and `--png` pictures of every method; a colour that would put a clipped channel under its clip leans to neutral; one colour for the frame (Global), which scored as well and drew the sky pale blue. `fr_112_a_white_sky_by_branches_stays_white` fails without the lean.
- **Rule:** an image method is looked at on real frames, two stops down as well as as it is, before it is chosen; a bench with truth also scores where it has none.

### A check that passed sent a whole build to the bin (session 10c)

- **Area:** resources-tooling
- **Seen:** with 6 GB free, `pgrep -fl "fotollection|tauri dev" || echo … && rm -rf target/debug` deleted the debug profile while the dev app ran.
- **Why:** the check was meant to stop the deletion, but it was a link in a `&&` chain: finding the app made it succeed, and success went on to `rm`.
- **Fix:** none needed beyond a rebuild of the dev app; the running binary was in memory.
- **Rule:** read a check's answer before a deletion, as an `if` or a separate step; never put it in a chain whose success means "go".

### A check that looked at a hidden word, and one that never opened a card (process review)

- **Area:** checks
- **Seen:** opening every folded card in each view made UI-LAYOUT-022 report "All" (the colour mixer's channel) within 8 px of the preview dialog's close button, in English and Hungarian.
- **Why:** with every card open the inspector scrolled, and "All" went up under the dialog's header, hidden by its scrolling box; the check clipped words across but not down, so a word scrolled out of sight still counted.
- **Fix:** UI-LAYOUT-022 skips the parts of words a scrolling ancestor hides, top and bottom; `shoot.mjs` checks each view folded and with every card open (`allChecksOpen`).
- **Rule:** a check that judges what is drawn clips by every box that clips, on both axes; a check is run on every state a view can take, its cards open as well as folded.

### A postcard went through the post and the post printed over its address (FR-073)

- **Area:** print-post, spec-request, checks
- **Seen:** the owner mailed a card made by the app (Praha to Debrecen, Magyar Posta, 2026-11-05); it arrived, but the post's orange sorting code ran across the foot of the card, over the last address lines, and its tracking label was stuck on the photo.
- **Why:** the layout filled the address side down to 5 mm from the foot and to 5 mm from the right edge. Postal services keep the foot of an address side for their code (Deutsche Post: 15 mm, unprinted) and want the address 15 mm from the edges; FR-073 checked the card's size against Deutsche Post's rules but never its address side.
- **Fix:** a *Postal use* switch (on by default, the owner's choice): `postcard::layout` keeps the last 15 mm of a landscape card free (`CODE_ZONE_MM`) and the address 15 mm from the right edge (`ADDRESS_EDGE_MM`); `sheet::layout` cuts the photo short above the zone and the sheet draws its line and "postal use" in seven languages along the card's foot. `fr_073_the_posts_coding_zone_stays_free` and `fr_073_postal_use_keeps_the_posts_zone_free` failed on the old layout.
- **Rule:** anything made to pass through a service (the post, a print shop's kiosk) follows that service's own layout rules, read from its documents, not only its sizes; and the real thing is tried once (a card posted) before it is called done.
- **Later (2026-11-15):** an independent reading of the posts' own rules found two more causes the first fix did not cover: Magyar Posta's guide asks that a picture postcard not be made on photo paper, and the coding zone must take ink (Deutsche Post, Magyar Posta's absorbency limit), which a glossy coating does badly. The manual and FR-073 now say so; the rules were read once, then again, and the second reading found what the first missed.

### A button sized by its words ran out of its card, in a card no check opened (FR-125)

- **Area:** ui-layout, checks
- **Seen:** in Hungarian, the date card's *A gép órájának beállítása egy fotó alapján…* ran 37 px past its card, cut by the card's edge with no ellipsis and no hint (owner's screenshot), although `FitText` was in every button and MEASURE passed.
- **Why:** two holes. A button is `shrink-0` and as wide as its words, so its words never lacked room inside it: the button grew instead, and the card clipped it. And MEASURE opened the inspector's Print and Info tabs only to measure their folded cards, so nothing inside a folded card was ever checked; its first try at opening them picked tabs by position and landed on Crop.
- **Fix:** `max-w-full` on every `Button`, so a button sized by its words stops at its container and its words fit by the three steps; MEASURE picks the Print and Info tabs by their words, opens every folded card and runs every check (UI-LAYOUT-001 reported the 37 px without the fix, nothing with it).
- **Rule:** words fit only where their box can be narrower than they are: a control's width is bounded by its container (`max-w-full`, `min-w-0`). A check walks what folds open, not only the folded view; and a check is shown to fail on the old code before it is trusted.

### Words measured before the font arrived stayed "fitting" while cut (FR-125)

- **Area:** text-i18n, ui-layout, checks
- **Seen:** the first Hungarian MEASURE pass showed *Az exportálás beállításainak módosítása* cut with no hint in 30 views, while `FitText` marked it `full`; in one view it was marked `cut` correctly.
- **Why:** the first measure ran in the fallback face, narrower than Be Vietnam Pro. When the face arrived the words grew but the button kept its width, so the `ResizeObserver`, watching the button, never fired, and the cached answer stayed.
- **Fix:** every mounted `FitText` is measured again on `document.fonts` `loadingdone` and once `document.fonts.ready` resolves.
- **Rule:** a measure of text is redone when the fonts load, not only when a box resizes; a text check runs in a language whose words are longer than the source (hu, the pseudo-locale `en-XA`), where a stale answer shows.

### Baseline names came from a regex's source, and a new language wrote baselines into the repo (FR-123, FR-125)

- **Area:** checks, text-i18n
- **Seen:** after the Settings sections were found by `say(key)`, the shots were named `settings-?:Gene…`, which matched no approved picture; and the first Hungarian and pseudo-locale passes wrote about forty new `chromium-hu-…` and `chromium-en-XA-…` baselines into `site/screenshots/baselines/`.
- **Why:** the names were cut from the pattern's text (`name.source.slice(2, 8)`), so changing how the pattern is built renamed every shot; `baseline()` writes a picture it does not find, whatever the language.
- **Fix:** each section has a tag from its English words (`section(key).tag`, the old names kept, `DataD` renamed `Data`); pictures are compared only for English and Vietnamese, the languages with approved baselines.
- **Rule:** a file name never comes from code built for something else (a pattern, a selector); a check that may write into the repo writes only what a person approves.

### The Colour tab offered to reset photos already at their original colour (FR-114)

- **Area:** state-cache, ui-blocks
- **Seen:** after *Back to original* on 422 photos, the card's red reset was still there and opened the same question again (owner: "already at the original colour, reset what?").
- **Why:** the button was disabled only when no photo was shown; whether any photo had a colour to take away was asked of Rust (`look_batch_plan`) only after the click.
- **Fix:** the card asks `look_batch_plan` with *Original* on every edit and ⌘Z (`revision`, `useLiveQuery`) and shows the reset only when it counts a photo; the 44 px header keeps its height. Test `fr_114_nothing_to_reset_after_a_reset`.
- **Rule:** a reset shows only while there is something to reset, and the count comes from Rust and follows every edit, as the Basic card's reset does; never a reset that is always there.

## 2026-11-11

### Moved to Eleventy, the carousels' notes were numbered 0: front matter renamed into a loop's variable (site, ADR-0049)

- **Area:** release-ci, checks
- **Seen:** after the move from Jekyll, every footnote mark in the landing page's carousels read 0.
- **Why:** Jekyll gives front matter as `page.title_key`; Eleventy puts it at the top level. Renaming `page.title_key` to `title_key` let the modes section's own loop variable `title_key` overwrite it, so `fn.html` looked up the notes of a page called `simple_title`.
- **Fix:** each page's front matter is one object, `pg` (`site/site.11tydata.mjs`), read as `pg.lang`, `pg.title_key`; every page built both ways and compared, line by line, until only what the workflow alone has was left.
- **Rule:** when moving a template engine, keep the page's own fields under a namespace of their own, and prove the move by diffing every page's HTML against the old build, not by looking.

### A Proxy on the site's words saw every key and none: Eleventy deep-copies global data (site, ADR-0049)

- **Area:** text-i18n, checks
- **Seen:** to find the English words a language's pages borrow, each language's words were wrapped in a Proxy that noted every key read. German, with no words of its own, was reported to show 440 of 444 keys, Performance-only keys included on its two pages.
- **Why:** Eleventy merges global data into each page's data with a deep copy (`@11ty/eleventy-utils` `Merge`), which reads every key once and gives the templates a plain copy; the Proxy saw the copy, never the render.
- **Fix:** in the check build (`I18N_MARK=1`) each borrowed text carries its key between invisible marks, and `scripts/check-site-i18n.mjs --build` reads the marks in the built pages of each published language, naming the key and the page.
- **Rule:** to learn what a template shows, look at its output, never at reads of the data; prove the check on a known gap (two Vietnamese words removed: both named, on the right pages).

### `replace: "[n]", x | default: y` defaulted the whole text (site)

- **Area:** release-ci, checks
- **Seen:** a count meant to fall back to English's (`d[pg.lang] | default: d.en`) was written inside `replace`'s arguments.
- **Why:** Liquid ends a filter's arguments at `|`, so `default:` applied to the text `replace` returned, and the count stayed empty for a language without one.
- **Fix:** the value is assigned first (`assign dl_n = d[pg.lang] | default: d.en`) and passed by name.
- **Rule:** a filter argument is a plain value; `scripts/check-site-i18n.mjs` fails on `, x | default:` in a template.

### The marked check build failed on an icon's name (site, ADR-0049)

- **Area:** text-i18n, release-ci
- **Seen:** with German published, the check build (`I18N_MARK=1`) stopped: `icons/⁣uses_items⁢plane⁤.svg` not found.
- **Why:** the marks went on every text of a borrowed list, and `uses_items` holds an icon's file name beside its words; the template built a path from it.
- **Fix:** the fields that are names, not words (`icon`, `logo`, `id`, `code`, `code2`), stay unmarked, in `eleventy.config.mjs` and in the translators' structure check.
- **Rule:** a list in the words files keeps names in fields of their own, named in that set; a new such field is added there in the same commit.

### The pages run failed on a sitemap written to `_site` while building elsewhere (site, ADR-0049)

- **Area:** release-ci, checks
- **Seen:** the first push of the languages failed the pages workflow at *Words of each language*: `ENOENT … open '_site/sitemap.xml'`; locally every check had passed.
- **Why:** the check build runs Eleventy with `--output=<temp>`, and the hook that writes the sitemap took `dir.output`, the configured `_site`, not the folder really written. Locally `_site` was there from an earlier build; on the runner the check runs first, before any `_site` exists.
- **Fix:** the hook writes to `directories.output` (the real output, `--output` included) and creates it.
- **Rule:** before a push that changes the build, run its checks from a clean tree (`rm -rf _site`, as the runner starts); a file written by a hook goes to `directories.output`.

### The words check passed locally and failed on CI: three texts only CI's data shows (site, ADR-0049)

- **Area:** checks, text-i18n
- **Seen:** the pages run named `footer_visits`, `footer_visits_hint` and `dl_count_split` in English on the four new languages; the same check had passed on the maintainer's machine.
- **Why:** those texts render only when the workflow's data is there (the visit count from Google Analytics, the latest release's split of downloads); locally the branches stayed closed, so the check never saw them.
- **Fix:** the check build stands in for the data only CI has (`visits`, `downloads`, `downloads.latest`) when it is absent, so every branch renders; proven by the same 12 failures locally before the words were added.
- **Rule:** a check that reads rendered pages renders them with every optional data file present; a new file the workflow writes gets its stand-in in `siteData` in the same commit.

### The short guides were ignored by git: `manual-*.md` meant the generated manuals (site, ADR-0049)

- **Area:** release-ci, checks
- **Seen:** the four short guides, written by hand as `site/_includes/manual-short-<code>.md`, were matched by `.gitignore`'s `site/_includes/manual-*.md`, the rule for the manuals `site-manual.sh` generates; committed as they were, CI would have built the site without them.
- **Why:** a name chosen beside generated files fell under their pattern; nothing checked that a source file the build needs is tracked.
- **Fix:** `!site/_includes/manual-short-*.md` in `.gitignore`, and `scripts/check-site-i18n.mjs` fails when a language's short guide is ignored (proven with the old `.gitignore`).
- **Rule:** a hand-written file beside generated ones gets a name no ignore pattern matches, or its own exception, and the check that needs it asks git, not the disk.

### `check-footnotes` read `fn: ["fn_raw"]` as a note named `"fn_raw"` (site)

- **Area:** checks
- **Seen:** nine notes were reported cited but listed nowhere once the new languages' words came in.
- **Why:** those files quote the names in their YAML lists, which YAML reads the same, but the check took the text between the commas as it was, quotes included.
- **Fix:** the check strips the quotes; the build was right all along.
- **Rule:** a check that reads YAML by pattern accepts every way YAML writes the same value, or reads it with the parser.

### CI was red for two days on `cargo fmt`, and nobody saw it (CI)

- **Area:** release-ci, checks
- **Seen:** while preparing Flathub on 2026-11-11, `cargo fmt --check` failed on `crates/core/examples/render_looks.rs`; CI had failed on its first step, *Rust fmt*, on every system since 5a73beb (2026-11-09).
- **Why:** the example came in a website commit (4082bd5) and was never formatted; the pushes after it changed only the site and the docs, which do not start CI, so its last red run stayed out of sight while the pages runs were green.
- **Fix:** formatted; `scripts/check-docs-with-code.sh <range>`, run before every push, now runs `cargo fmt --all --check` when the range touches a `.rs` file (proven on the old file).
- **Rule:** after a push, look at every workflow it started, CI too, not only the one the change was about; a Rust file in a website commit is still Rust.

### The print size list lost its top again: under the title bar, opening upwards (FR-052, UI-LAYOUT-021)

- **Area:** ui-layout, checks
- **Seen:** in the photo preview's Print tab on macOS, the size button sat low in the column; its list opened upwards and its first sizes went under the window's title bar (owner, 2026-11-11), three days after the item-aligned fix above.
- **Why:** the popper list kept inside the window, but Radix measures the window, not what covers it: the app's own title bar (`--titlebar`, FR-052) sits above every popup at `z-[60]`. UI-LAYOUT-021 checks a list against the bar, yet its only case opened the list downwards from the main panel, in the browser with no bar.
- **Fix:** `windowEdges()` (`lib/window-edges.ts`) gives every `SelectContent` and `PopoverContent` a `collisionPadding` of the bar's height plus 8 px at the top, 8 px elsewhere. The shoot adds the owner's case: the preview's Print tab, the last size chosen, a 700 px tall window, the macOS bar (`open({ os: 'macos' })`). On the old code it failed (the list from 9 px, the bar ending at 28); with the fix it passes.
- **Rule:** a check is only as good as its cases: test a popup in each direction it can open (down and up), with the window's chrome present, from where the user meets it, not only from the first place it is easy to reach. Something drawn above popups is a collision edge too.

## 2026-11-10

### Holding the landing page's photo showed its original only now and then (site, FR-079)

- **Area:** checks
- **Seen:** on the landing page's Looks, press and hold the photo worked once, then not; the first fix (pointer capture, `draggable="false"`) passed a scripted test in Chromium, and the owner still saw it fail.
- **Why:** the press landed on an `<img>`; Safari starts its own image drag on a mouse press even when `pointerdown` is prevented, and that drag cancels the press; a quick press also looked like nothing, as the original faded in over 200 ms. The test held one point, in one engine.
- **Fix:** the pictures take no pointer events (`pointer-events: none`, `-webkit-user-drag: none`), the frame around them takes the press and captures it, and while held the original shows at once; tested 20 presses at random points, lengths and moves, in Chromium and WebKit, 20 of 20 each.
- **Rule:** a gesture on a picture is listened for on its frame, never the `<img>`; test a gesture many times with random timing, in WebKit as well as Chromium.

### The website stopped deploying: the runner image lost a tool the APT step needs (site, ADR-0035)

- **Area:** release-ci
- **Seen:** the phone table fix was pushed but the site kept the old CSS; the *pages* workflow failed at *APT repository* with `apt-ftparchive: command not found`, two hours after the same step passed.
- **Why:** `scripts/apt-repo.sh` relied on `apt-ftparchive` (apt-utils) being on GitHub's `ubuntu-latest` image; the image changed and dropped it. Nobody watched the pages run after a site push, so a broken deploy looked like a cache.
- **Fix:** the step installs apt-utils when the command is missing (`pages.yml`).
- **Rule:** a workflow installs every tool its scripts call instead of trusting the runner image; after a push that changes the site, check the *pages* run before saying it is live.

## 2026-11-09

### One panicking image request would abort the whole app: rayon kills the process without a panic handler (NFR-011, ADR-0048)

- **Area:** rust-concurrency
- **Seen:** an audit of what happens when one part fails (owner, 2026-11-09: "one block or service failing must never take the app down") found every image request run as `interactive_pool.spawn`, on pools built with no `panic_handler`; 96 synchronous commands run on the main thread, where tao stops the app on a panic.
- **Why:** rayon catches a panic in `install` and hands it to the caller, but a panic in a `spawn`ed job with no handler calls `abort()`: the process dies, whatever `panic = "unwind"` says. Only rawler was inside `catch_unwind`; JPEG, PNG, EXIF and RAW previews were not, so one corrupt file reaching an unforeseen path was enough.
- **Fix:** every pool through `pool::contained` (a panic handler; the panic hook already logs it); a request's responder wrapped in `Reply`, which answers 500 with `ERR-RUS-0005` when dropped unanswered; the invoke handler runs each command inside `catch_unwind` and rejects the call with `ERR-RUS-0005`. The test spawns a panicking job: it died with SIGABRT before the handler, it passes after.
- **Rule:** `panic = "unwind"` is not containment: every thread, pool and handler that runs our code says what happens to a panic in it (ADR-0048's table), and a new pool is `pool::contained`.

### A job thread that died left its UI running for good: nothing sent its end (NFR-011, ADR-0048)

- **Area:** rust-concurrency, checks
- **Seen:** the same audit traced each `std::thread::spawn`: a panic in the export thread left the dialog "exporting" and its job in `jobs`, which made every later preview pass sleep; in the analysis, `running` kept the dead job, so *Find best shots* returned it forever; a dead thumbnail pass left its progress bar; autosave, the memory watcher and the prefetch (`Once`) simply stopped.
- **Why:** each job sent its end event as its last line, so a panic before it skipped it, and nothing ever restarted a worker of the app's life.
- **Fix:** `supervise::spawn(name, work, ended)`: on a panic `ended` sends the end and clears the job; `supervise::forever` restarts a worker with a 1–60 s back-off; every thread goes through them, and `clippy.toml` refuses bare threads and pools. The test of a panicking job failed on a bare thread (no end) and passes now.
- **Rule:** a job's end is guaranteed by its starter, not by its last line; a worker of the app's life is restarted, not trusted. A rule that a helper exists is enforced by the compiler (clippy's `disallowed-methods`), not by memory.

### One panic holding the library lock would fail every later command: std's locks stay poisoned (NFR-011, ADR-0048)

- **Area:** rust-concurrency
- **Seen:** the audit counted about 200 lock sites in the Tauri layer, all turning a poisoned lock into an error or a silent skip, and none healing: a panic while `library.write()` was held would make every later command answer `internal` and autosave return early, for the rest of the run.
- **Why:** `std::sync::Mutex` stays poisoned for good once a holder panics; each site handled the `Err` as a failure, which is right for one call and wrong for a whole session.
- **Fix:** `fotollection_core::lock::{Mutex, RwLock}` keep std's API (`lock()` still returns a `Result`, so no call site changed) but recover the data, clear the poison and log once; the Tauri layer and the core's caches use them. The test poisons a lock in a panicking thread and reads it back; without the clearing it failed.
- **Rule:** fix a pattern at its type, not at its 200 uses: a wrapper with the same API changes behaviour everywhere at once, and the compiler finds the few places it does not fit.

### One bad caption reset every setting and saved look, in silence (NFR-011, ADR-0048)

- **Area:** state-cache
- **Seen:** the audit of user data found that any field `validate` refused in `settings.json` (a caption with a control character, an unknown print size, a duplicate camera) quarantined the whole file: custom sizes, cameras, fonts, saved looks and addresses all went back to their defaults, the `.bak` beside it was never tried, and the only report was an `eprintln!` nobody sees.
- **Why:** the loader had two answers, valid or corrupt, made for an untrusted bundle and reused for the machine's own file, where losing everything for one field is the worse failure.
- **Fix:** `settings_store::load_machine`: the `.bak` first, else part by part (each top-level part read and checked alone, a bad one at its default), the damaged file copied aside by time; `ERR-CFG-0010`…`0013`, told once after start-up (`take_startup_notices`). The bundle's reader stays strict. A test breaks one caption and keeps the addresses; it failed strictly before.
- **Rule:** a loader says what it costs when it fails, and the user's own data is kept part by part; strict all-or-nothing is for input from outside. A recovery is never silent.

### One component that threw blanked the whole window: the interface had no error boundary (NFR-011, UI-STATE-010)

- **Area:** ui-blocks, checks
- **Seen:** the audit found no `ErrorBoundary` anywhere in `ui/src` and no root error options: a render error in any card, a dialog or the gallery would unmount the whole tree, leaving an empty window; errors in handlers and promises reached only the console.
- **Why:** React keeps rendering only what a boundary protects; without one, the root is the boundary and the root unmounts.
- **Fix:** `PartBoundary` inside the blocks that hold parts (cards, panels, dialogs, the viewer, Settings, the folder list, the main view) with `PartFailed` (*Try again*), an `AppBoundary` at the root with *Reload*, and every caught or unhandled error logged through Rust (`ERR-UI-0001`, `0002`). UI-STATE-010 breaks every card, then the main view, in a build with `VITE_FAULTS=1`: with a boundary that rethrows, the whole window failed; now only the part does. The fault hook is absent from a normal build.
- **Rule:** a block that holds other parts owns their failure: it wraps them in a boundary, so a new card inherits it. A test hook lives behind a build flag that releases never set, and that is checked in the built files.

### A project lost its colour and its postcard font on another computer, and a session lost an unplugged drive's edits (FR-023, ADR-0048)

- **Area:** state-cache
- **Seen:** the 2026-11-09 audit of user data: a bundle carried fonts and logos but no LUT, though DATABASE said it did, so a look with a LUT came out without it elsewhere, silently; the postcards' font was neither carried nor remapped, and a reused font id could name another font; a session restored with a folder missing (a drive not plugged in) kept only what was loaded, so the next autosave dropped that folder's edits.
- **Why:** each part was added for the machine it was built on: LUTs (FR-070) and the postcard font (FR-076) came after the bundle and were never added to it; the session's restore filtered missing folders out, where opening a project kept them as pending relinks.
- **Fix:** bundle v2 with `looks/<hash>` parts (checked by hash and by the LUT parsers, installed on opening), `used_fonts` and `merge_settings` take the postcard font, `remove_font` and the loader clear a dangling one; the session keeps missing folders in `pending` and autosave writes their rows back. Asset writes are durable (`atomic::write_durable`), leftovers swept at start-up, the export folder set only by Rust's dialog, place names without control characters, the frame's font and logo scale checked. Each has a test; the postcard tests failed on the old logic. One thing was decided, not done: LUT files are never deleted automatically, since older projects carry none.
- **Rule:** when a feature adds something a photo or a setting refers to (a file, an id), add it to every container that carries the reference (the bundle, `.fotosettings`) and to every place that clears it, in the same commit; and a test of "a dangling reference falls back" sets the feature on, or a default can hide it.

### Opening a project overwrote this machine's settings: one copy of the settings served two owners (FR-023, ADR-0048)

- **Area:** state-cache
- **Seen:** the 2026-11-09 audit: opening a `.fotollection` replaced the machine's custom sizes, stamp, shared look, postcard settings, frame and camera profiles, with one `.bak` as the only way back; the owner chose that a project keeps its own settings.
- **Why:** `AppState.settings` was both the open document's settings and the machine's saved ones, so whatever a project brought was written to `settings.json`.
- **Fix:** two owners: `AppState.defaults` is the machine's (what `settings.json` holds, changed only by *Use this project's settings*), `AppState.settings` and `frame.settings` the open document's (in its bundle and, since the unreleased v12, in the session); opening adds only the fonts, logos and cameras the machine lacks and joins custom sizes. The merge test that expected a project to overwrite a local camera now expects it kept.
- **Rule:** when one value has two owners (a machine and a document), give each its own copy and say which one each write goes to; a test that asserts the old overwrite is a decision to revisit, not to keep.

### The Windows build broke on a lock method the Mac never compiled, and a test went in without clippy (NFR-011, ADR-0048)

- **Area:** release-ci, checks
- **Seen:** CI's `build (windows-latest)` failed on b411be0: `no method named try_lock` for `fotollection_core::lock::Mutex` in `camera.rs`'s `#[cfg(windows)]` connect. The same day, S4's commit held a clippy error in a test added after the last clippy run.
- **Why:** the healing lock copied std's `lock`, `read` and `write`, and the compiler checked every use, but only on macOS: code under `#[cfg(windows)]` is not compiled here, and `cargo clippy --target x86_64-pc-windows-msvc` stops on `tract-linalg`'s build script (it needs MSVC). The test: clippy ran before the test was written, and the commit chain ran fmt, lint and docs, not clippy again.
- **Fix:** `Mutex::try_lock` (a poisoned lock heals, a busy one is `Err(Busy)`); every `cfg(windows)` or `cfg(target_os)` file searched for std lock methods the wrapper lacks (none left); the test written with an initializer and amended before the push.
- **Rule:** a type swapped behind std's API is checked against every platform's code: grep the `cfg(windows)` / `cfg(target_os)` files for the methods used, since this Mac cannot compile them; and the last step before a commit is the full chain again (`cargo fmt --check && cargo clippy … && cargo test`) after the last edit, never an earlier run.

### The print size's "Tạm được" was cut off on Windows; the checks never showed that verdict (FR-026, UI-LAYOUT-024)

- **Area:** ui-layout, text-i18n, checks
- **Seen:** on Windows the photo preview's print size button showed "10 × 15 cm · 2:3 [Tạm được…" cut at the chevron (owner's screenshot, 2026-11-09).
- **Why:** the verdict badge was part of the chosen item's text, which the button repeats; on Windows' wider text it did not fit. The harness never saw it: the demo photos are large, so every size was *sharp*, the short badge. Shown on purpose (every size *acceptable* in the Print tab), the old code failed two other checks the same badge had escaped: white on the warning orange was 4.41:1 (AA asks 4.5), and the frame's *Logo hãng* choice was 63 px in 44.
- **Fix:** the button hides the badge (`[data-verdict]`), the chosen size's verdict has its own line below; `--warning-solid` lightness 0.58 → 0.565 (4.73:1); *Logo hãng* → *Hãng*. UI-LAYOUT-024 (no badge cut by its box) and the `verdict` stress view in the bridge.
- **Rule:** a state the demo data never reaches (a small photo's verdict, an error badge) gets a stress view that forces it, or no check ever looks at it; a dropdown's button holds words only.

### Sixteen places the docs disagreed with each other or with the code (docs, ADR-0006)

- **Area:** docs
- **Seen:** the 2026-11-09 audit read the docs on user data and errors side by side: OPTIMIZATION said `panic = "abort"`, the code unwinds; EXTENSION and ARCHITECTURE named settings v14 and project v5 or v11 (18 and 12); the storage map listed `recent.json`, `presets/` and a shell log no code writes, and none of the settings copies, camera sessions or analysis; the cache limit was 2 GB in one doc and 5 in another; the version popover, gone since v0.12.0, was still where the language, the theme and *Report a problem* live in four docs; SECURITY's polyglot list was not the code's; EXTENSION said unknown fields are ignored where the code refuses them.
- **Why:** each change updated the doc its DOCS_GUIDE row named, not the other docs that repeat the fact; numbers and places written twice drift.
- **Fix:** all of them corrected in one pass, each to the code (S6 of the 2026-11-09 plan).
- **Rule:** a fact lives in one doc and the others link to it; when a change moves a fact (a version, a limit, where a control lives), grep every doc for its old value before the commit, not only the row's doc.

### A preset was paired with the wrong photo by its lowest ΔE, and a synthetic veil without sky said Dehaze was weak (FR-089, FR-115)

- **Area:** measure, image-colour
- **Seen:** `preset_bench` paired each Lightroom export with the preset that brought it closest; for one Canon photo it picked the other preset, whose numbers then said "our look makes it worse". Separately, Dehaze took out only 37 % of a known synthetic veil, against the 50 % the test asked.
- **Why:** pairing by ΔE assumes our mapping is already good, the very thing being measured; the export's own XMP names the preset's settings exactly (two other exports carried no preset at all, pixel for pixel the plain one). The synthetic scene had no sky, so the dark channel's brightest place was a lit wall under the veil, not air, and the air's colour came out too dark; a real photo with a sky does not do that.
- **Fix:** pairs come from the XMP, key by key (RESULT §39 counts only those); the scene has a sky band and the veil is measured below it (`dehaze::clear_scene`, `below_sky`). Then 20.3 → 1.7 ΔE at +100.
- **Rule:** never use the quantity being measured to choose what to measure it against; check that the ground truth is what it claims (metadata, identical pixels) first. A synthetic test scene holds what the method's prior expects of a real one (a sky for haze), or its failure says nothing about the method.

### The place picker lost its role when it became a shared block, and the website's shots stopped (FR-052, a11y)

- **Area:** ui-blocks, checks
- **Seen:** `site/screenshots/build.sh` timed out waiting for the place picker's combobox, the day after every popover picker became `PickerTrigger`.
- **Why:** the old place button carried `role="combobox"` by hand; the new block was a plain `<button>`, so assistive technology no longer heard a picker, and the shot that opens it by that role found none. `ui-check` passed, as none of its views opens that picker.
- **Fix:** `PickerTrigger` is a `combobox` itself, for every picker that uses it. That alone failed UI-A11Y-002 on the manual's chapter picker: a combobox takes no name from its words, so the block now takes a `label` that is both what it shows and its `aria-label`.
- **Rule:** when a hand-made control becomes a shared block, carry its roles and ARIA into the block (a role changes how its name is computed: check the name too), and run the screenshot build as well as `ui-check` before a release: it walks paths the checks do not.

### A link to a renamed ADR passed every local check and failed the docs workflow after the push (docs, ADR-0006)

- **Area:** docs, checks
- **Seen:** the v0.14.0 push failed CI's *Internal links and anchors*: DATABASE.md linked `adr/0028-camera-sessions-temporary-folder-in-app-data.md`, a name the ADR no longer has (`0028-camera-sessions-saved-on-demand.md`).
- **Why:** the link was written from memory of an old title in the 2026-11-09 docs pass; `check-docs.sh` checked IDs and the ADR index but not where links point, which only CI's lychee did.
- **Fix:** the link corrected; `check-docs.sh` now checks that every relative `.md` link in the docs, READMEs, CHANGELOG and CONTRIBUTING reaches a file, proven failing on the broken link before the fix.
- **Rule:** copy a doc's link from its file name, never from memory; a check that only CI runs is also run by `check-docs.sh` when it can be.

## 2026-11-08

### `select-none` on the app's root left every dialog selectable (FR-099)

- **Area:** ui-blocks
- **Seen:** nearly any text could be highlighted, a card's title in the photo preview among them, and a right click opened the web view's menu with *Inspect Element* (owner, 2026-11-08: "this is an app, not a web page").
- **Why:** `#root` was `select-none`, but Radix draws dialogs, popovers and menus into portals under `<body>`, outside `#root`, so the preview, Settings and every menu were selectable; nothing refused the web view's context menu or keys. *Inspect Element* itself was the dev build's (releases have no devtools).
- **Fix:** selection off on `html` and `body`, back on for fields and `Selectable` (a photo's facts, error messages); `lib/no-web.ts` refuses the context menu, the browser keys and image drags; `check-lego` refuses selectable text by hand, `check-docs` refuses devtools in releases.
- **Rule:** a rule meant for the whole app is set on `html`/`body`, never on `#root`: portals live outside it. Check a new global rule inside a dialog and a popover, not only on the main view.

### A content security policy breaks only the release build (SECURITY.md §2)

- **Area:** release-ci
- **Seen:** a security review (2026-11-08) found `connect-src` without the app's own `fotothumb:` protocol, while the interface `fetch()`es looks' tables and errors from it; the GPU look and the hover preview would fall back or fail in releases, silently, and every dev session looked fine.
- **Why:** the dev app loads the page from Vite and applies no CSP; only the built app does, so a CSP gap never shows while developing.
- **Fix:** `connect-src` names `fotothumb:` and `http://fotothumb.localhost`; a test of the CSP and a release-build check before each release follow (the security checks).
- **Rule:** anything the page loads or fetches is checked against the CSP when written, and the release build is opened before a release with an eye on CSP violations.

### The histogram was soft on Windows only: a stretched, blended SVG is scaled as a picture (FR-098)

- **Area:** image-colour, release-ci
- **Seen:** the histogram's curves looked blurred on Windows, sharp on a Mac (owner, 2026-11-08).
- **Why:** the SVG was a 255 × 1000 `viewBox` stretched with `preserveAspectRatio="none"`, its channels blended with `mix-blend-mode`. Chromium (WebView2) draws a blended layer once as a bitmap and scales it; at Windows' 125 % or 150 % that scaling interpolates, while a Retina Mac at exactly 2× hides it.
- **Fix:** `HistogramPlot` draws on a canvas sized in device pixels (`clientWidth × devicePixelRatio`), blending with the canvas's own `multiply`/`screen`, redrawn on resize, on a new display scale and on a theme change.
- **Rule:** a picture drawn from numbers (curves, charts) is drawn at the device's pixels, never a stretched SVG with blend modes; check it at a fractional scale (125 %, 150 %), not only on a Retina screen.

### The inspector's foot flashed on each next photo: a hint read `current`, not the last answer (FR-095)

- **Area:** ui-layout, state-cache
- **Seen:** pressing → in the photo preview, the key hints at the foot of the right column jumped once (owner, 2026-11-08).
- **Why:** `canDrag` read `useLiveQuery(…).current`, which is `null` from the moment the photo changes until Rust answers; the *Drag to frame* hint left and came back, and the centred lines moved. A postcard's reuse note read `current` the same way and blinked as cards were flipped.
- **Fix:** what is only shown (the hint, the cursor, the note) reads `.data`, the last answer; what acts on the photo (the drag, the crop editor) still waits for `.current`.
- **Rule:** in `useLiveQuery`, `.data` is for what the user sees, `.current` only for what changes the photo. A card that may come and go per photo keeps its room or its last state; never `return null` or a `key` per photo in an inspector card.

### `aria-hidden` did not hide a visible key from axe's name check (UI-A11Y-002, FR-079)

- **Area:** checks, ui-blocks
- **Seen:** `MEASURE=1` reported `label-content-name-mismatch` on every numbered look tile of Simple mode (23 times); hiding the key with `aria-hidden`, then naming the tile by its words alone, changed nothing.
- **Why:** axe takes the *visible* text of the button, what is painted, whatever `aria-hidden` says, and asks that its words ("0", "original") appear in a row in the accessible name. The key `0` drawn as a text node before the name is visible text that "Original (0)" does not hold in that order.
- **Fix:** the key is drawn by CSS (`after:content-[attr(data-key)]`), not a text node, and told to readers by `aria-keyshortcuts`; the tile is named by the words it shows (`Filmstrip`'s `name` and `keys`).
- **Rule:** a label's visible words must be a run of words in the accessible name (WCAG 2.5.3); a decoration that is text (a key, a count) is drawn by CSS or put after the name in the same order. Read the checker's source before a third guess.

### The filmstrip's chosen ring was cut, and the checks could not see it: headless Chromium hides scroll bars (FR-100, UI-LAYOUT-016)

- **Area:** ui-layout, checks
- **Seen:** the photo shown in the filmstrip lost the top of its ring once the strips folded with motion (owner, 2026-11-08: "how many times now").
- **Why:** the fold wraps the cells in a box that clips (`overflow-hidden`, needed to fold). Under a header the row had 88 px of room (96 less `pb-2`) for 80 px cells, 16 px of padding and the 8 px scroll bar: 104 px. Before, the extra spilled out unseen; now it is cut. The screenshot checks never saw it: Playwright starts Chromium with `--hide-scrollbars`, so their strip was 96 px and the ring just fitted.
- **Fix:** the row is the strip's 96 px with `py-1`: 80 + 8 + 8, the ring inside the padding (`filmstrip.tsx`). The harness shows scroll bars (`ignoreDefaultArgs: ['--hide-scrollbars']`), and `layoutChecks` gained UI-LAYOUT-016: a ring or an outline lies inside every box that clips it. It failed on the old strip first.
- **Rule:** a box that starts to clip (a fold, a scroll) is sized for everything inside it, rings and the scroll bar included, never by luck of overflow; a check is run as the app runs (scroll bars, fonts, scale), or it proves nothing.

### The histogram drew a straight slope: a `moveTo` started a new shape (FR-098)

- **Area:** image-colour, measure
- **Seen:** on a night photo with a look, the blue channel was a straight line from its peak down to the right end (owner, 2026-11-08: "is this histogram abnormal with looks?").
- **Why:** the canvas version traced each channel with `moveTo` at its first level after the area's foot `moveTo(0, h)`; the second `moveTo` began a new shape, which `closePath` closed back to the first level. A night photo's blue is mostly level 0 (334,541 of 480,000 samples here), so the closing edge ran from the bottom right up to the top left. Rust's counts were right (`histogram::measure`, checked on the photo).
- **Fix:** an area's points are all `lineTo` after its foot; only the light's line starts with `moveTo` (`histogram-plot.tsx`).
- **Rule:** when a picture of numbers looks odd, check the numbers first (a one-off example on the photo), then the drawing; in a canvas path, one `moveTo` per shape.

### A cherry-pick dropped a commit's CHANGELOG line, and the push of `main` would have failed (release, ADR-0006)

- **Area:** release-ci, docs
- **Seen:** after merging `release/0.13` into `main`, `check-docs-with-code.sh origin/main..HEAD` refused `c51c7bd`, the zoom fix cherry-picked for v0.13.3: code without a doc. The release branch's own CI had passed, as a new branch checks only its last commit.
- **Why:** cherry-picking `1fe92a5` onto v0.13.2 met a conflict in CHANGELOG.md (the v0.14 lines it sat among), and the resolution kept the code and dropped the line; the changelog came later in `38a5e8d`. The branch was pushed and released from, so the commit cannot be rewritten.
- **Fix:** `scripts/docs-with-code-exempt.txt` lists published commits whose doc came later, each with its reason; the range check skips only those.
- **Rule:** after each cherry-pick, check the commit still holds its doc (`git show --stat`); run `check-docs-with-code.sh <base>..HEAD` on a release branch before pushing it, not only on `main`.

### A security release went out without raising the minimum safe version (FR-103, release)

- **Area:** release-ci
- **Seen:** v0.13.3 shipped security fixes, but its notes still carried `minSafe 0.10.0`, so the apps that most needed it showed only the quiet "a newer version" notice (owner, 2026-11-08).
- **Why:** raising `minSafe` was a sentence in RELEASE.md §5, not a box of the release checklist, and v0.13.3 was released by hand from a branch, where `release.sh`'s prompts never ran.
- **Fix:** `.github/update.json` at `0.13.3` on `main` and `release/0.13`, the published notes' marker replaced with `gh release edit`; a checklist box in RELEASE.md §6; a test that the repository's note reads and is never above the version.
- **Rule:** every release asks "does an older version need to be warned off?" before it is tagged; the reason is one plain sentence ("Security patches"), the details are the CHANGELOG's.

### A list that should scroll spilled over the card's hint: `max-h` on a ScrollArea never reached its viewport (FR-114, FR-095, UI-LAYOUT-017)

- **Area:** ui-layout, checks
- **Seen:** the gallery's Colour tab drew its last look over the import hint under it (owner, 2026-11-08: "the dropdown eats into the text").
- **Why:** shadcn's `ScrollArea` puts the class on its root and gives the viewport `size-full`, 100 % of the root's height. A root with only `max-h-*` has an auto height, so the 100 % resolved to the content's height: the viewport grew with its rows, never scrolled, and spilled out of the root, which does not clip. History's `max-h-52`, and two dialogs' `max-h-[50vh]`, had the same fault; no check looked for it.
- **Fix:** the root is a column and the viewport `min-h-0 flex-1` (`components/ui/scroll-area.tsx`), so a `max-h` on the root bounds the viewport. `layoutChecks` gained UI-LAYOUT-017 (a viewport never past its root), which failed on the old block first.
- **Rule:** a height limit is checked where the scrolling happens, not where the class is written; a block that sizes from a percentage needs a parent with a definite height or a flex column.

### A batch of looks changed nothing in the grid: "thumbnails stay plain" outlived its reason (FR-114, ADR-0047)

- **Area:** state-cache, spec-request
- **Seen:** the owner gave black and white to 96 photos from the new Colour tab; the grid stayed in colour (2026-11-08).
- **Why:** ADR-0036 decided thumbnails stay plain when a look was one photo's edit, seen in its preview. FR-114 was planned and built on that sentence (its PRD text even said "nothing is redrawn") without asking whether the gallery, now the place a batch is made, still worked without it. The T1's key and address carried nothing of the look.
- **Fix:** ADR-0047: Rust colours the plain T1 when served (1.1 ms), keeps it in memory (32 MB), and the colour's key is part of the thumbnail's address; a batch colours its thumbnails with the import's progress bar.
- **Rule:** when a feature moves an action to a new place (one photo to many, the preview to the gallery), re-read the old decisions that held because of the old place, and check the result where the user looks, not where the data changed.

### An overlay scroll bar sat on a list's words, and each scroll bar had its own size (FR-114, UI-LAYOUT-018)

- **Area:** ui-layout, ui-blocks, checks
- **Seen:** in the gallery's Colour tab the group's count "8" touched the list's scroll bar; the bars of lists were thicker than the gallery's (owner, 2026-11-08: "there will be many scrolls").
- **Why:** Radix draws its bar over the content's right edge (overlay), so a list inside a card had no room kept for it; the bar was 10 px with its own padding while the gallery's native bar is 8 px with a 4 px thumb. The first check for it found nothing: Radix mounts the bar only under the pointer, and the threshold looked for overlap, not closeness.
- **Fix:** one bar for every `ScrollArea`, 8 px with 2 px clear on each side as the gallery's; `gutter` keeps 12 px on the right of a list inside a card (History, the look library). UI-LAYOUT-018 checks every area that does scroll: its words end the bar's 8 px and 4 px more before its edge, measured at their clipping box when cut with an ellipsis. It failed on the old list first.
- **Rule:** every new scrolling list inside a card uses `ScrollArea gutter`; never a scroll bar of its own size. A check for something drawn on hover is made on the condition that draws it (here: the area scrolls), not on the element itself.

### Each pop-up dialog had its own width, and a three-button footer ran out of the narrowest (UI)

- **Area:** ui-blocks, ui-layout
- **Seen:** the Colour tab's question, 384 px wide, held three buttons in Vietnamese edge to edge; the other pop-ups were 320, 384, 448 or 512 px each (owner, 2026-11-08: "roomy, one size for every pop-up").
- **Why:** shadcn's `AlertDialog` defaults to `max-w-sm` and every `Dialog` set its own `sm:max-w-*`; footers were one row that never wrapped, so words could only overflow.
- **Fix:** one width (512 px) in `components/ui/dialog.tsx` and `alert-dialog.tsx`, footers that wrap; `check-lego` refuses a pop-up of its own size, three photo dialogs excepted by name.
- **Rule:** a size a family of blocks shares is set once in the block, never at each use; a row of buttons always wraps.

### A dialog's name field touched its footer's line: a form left the dialog's spacing (UI-LAYOUT-019)

- **Area:** ui-blocks, ui-layout
- **Seen:** *Save as look*'s name field sat on the line above *Cancel* and *Save* (owner, 2026-11-08: "the dialog is stuck").
- **Why:** a dialog spaces its blocks 16 px (`grid gap-4`), but the field and the footer were inside a `<form>`, one block to the dialog, with no spacing of its own; the footer's negative margins brought its line up to the field. `pt-3` on the footer only moved the buttons down. Two other dialogs with forms had the same shape.
- **Fix:** `DialogForm` (`components/ui/dialog.tsx`) spaces a form as the dialog does; *Save as look*, *Copy settings* and *New project* use it. `check-lego` refuses a hand-made `<form>` in a file with a dialog, and UI-LAYOUT-019 checks a footer is 12 px or more under what is above it.
- **Rule:** a wrapper added inside a block that spaces its children (a form, a div for a ref) takes their spacing away; wrap with a block that spaces the same, never with a bare element.

### A look saved from the Looks card did not appear on the strip: each card held its own copy of the library (FR-079)

- **Area:** state-cache
- **Seen:** *Save as look* named the photo's look "Sáng nhẹ" in the Looks card, but the strip under the photo did not list it (owner, 2026-11-08).
- **Why:** `useLooks` kept the library in each component's own state; a module variable only seeded new mounts. The card reloaded its own copy after saving; the strip, mounted with the old list, was never told. Any import, rename or removal had the same gap between cards.
- **Fix:** the library is one store for the app (`useSyncExternalStore`, as `use-ui-settings`): asked once per run, and every change publishes the new list to every card.
- **Rule:** data that more than one mounted component shows is a shared store, never state per component seeded from a module variable; after an action, check every place that shows the result, not only the one that did it.

### The strip's right-click menu was too wide and its red row too low: a menu copied, not a menu block (UI)

- **Area:** ui-blocks
- **Seen:** right-clicking one of your looks opened a 256 px menu for two short rows, its *Remove* 24 px high under a 32 px *Rename* (owner, 2026-11-08: "ugly, too long and too narrow, the button too low, wrong against the style").
- **Why:** the menu was copied from *Presets & LUTs*' ⋯ menu, which had the same faults: a width written by hand (`w-64`), and `RemoveButton wide small` where every row of a list is 32 px. Five menus each set their own width; no block owned what a menu is.
- **Fix:** `MenuContent` (`components/forms/menu-content.tsx`): as wide as its rows (192–320 px), `ListRows` inside, every row 32 px; the five menus use it, and `check-lego` refuses a menu sized by hand and a wide button made small.
- **Rule:** before copying a block from another card, check it against STYLE_RULE §4 first: a copy spreads its faults. A pattern used twice is a block in `components/`.

### The app's window could not be moved while the photo preview was open: a modal turned the pointer off on <body> (FR-052, FR-095, UI-LAYOUT-020)

- **Area:** ui-layout, checks
- **Seen:** with the photo preview open, the window could not be dragged by its title bar (owner, 2026-11-08: "the preview is built on the app's window").
- **Why:** the title bar sits above dialog overlays (`z-[60]`) for exactly this, but Radix's modal dialogs set `pointer-events: none` on `<body>`, leaving only the dialog's content live; the bar inherited `none`, so Tauri's drag region never got the press. On Windows its minimise, maximise and close buttons were dead behind any dialog too.
- **Fix:** the bar takes the pointer back (`pointer-events-auto`) and is marked `data-window-chrome`; `DialogContent` lets a press on it through instead of taking it for a click outside, which would close the dialog. UI-LAYOUT-020 checks the bar takes the pointer while a dialog is open; it failed 34 times without the fix.
- **Rule:** what must work above every overlay (the window's bar, a global hint) takes the pointer back explicitly and is let through by the overlay's outside-click handling; test it with a dialog open, not only on the main view.

### The colour mixer's eight dots overflowed their buttons: a swatch row's padding was sized for words (FR-079, UI-LAYOUT-008)

- **Area:** ui-blocks, ui-layout
- **Seen:** ui-check found 176 UI-LAYOUT-008 findings on the new Color Mixer card: each 16 px dot sat in a button with 10 px of room, in every preview, theme and language.
- **Why:** `SwatchToggle`'s items keep 6 px of side padding for a dot beside its name; eight dot-only items in a 300 px column leave 22 px a button, and the padding ate 12 of it.
- **Fix:** a `dense` swatch (a dot alone) has no side padding, so the dot gets the button's whole width; the matrix passes again.
- **Rule:** a block's padding is sized for its widest use; when a block gets a new variant (more items, no label), run ui-check on the narrowest column before calling it done.

### The print size list lost its top: Radix's item-aligned lists open over their button (FR-052, UI-LAYOUT-021)

- **Area:** ui-blocks, ui-layout, checks
- **Seen:** choosing a size low in the print size list, then opening it again, drew the list over the window's top, its first sizes cut off (owner, 2026-11-08), and "every dropdown in the app is coded its own way": the place picker was an outline button, the manual's a third kind.
- **Why:** shadcn's `SelectContent` defaulted to Radix's `item-aligned`, which puts the chosen row over the button and grows up from there; with the last row chosen the list starts above the window, behind the title bar. Popover pickers had no block, so each copied a `Button` its own way.
- **Fix:** `SelectContent` defaults to `popper`, aligned to its start: the list opens under its button, or above it, within the room the window has. `PickerTrigger` draws a popover picker's button as a Select's. UI-LAYOUT-021 opens the list with the last size chosen; it failed twice on the old code (out of the window, over its button). `check-lego` refuses `position=` on a `SelectContent` and `role="combobox"`, both proven on the old code.
- **Rule:** a shadcn primitive's default is a design choice too: check it against the app's rule before using it twelve times. Test a list with its last item chosen, at the window's edge. Also: a grep for findings must match every test ID (`UI-[A-Z0-9]+-`): `UI-A11Y` hid behind `UI-[A-Z]+-`.

### The cards dropped under the pointer on the first slider step: a third "nothing jumps" fault, and the check only pressed keys (FR-079, UI-STABLE-001)

- **Area:** ui-layout, checks
- **Seen:** dragging a Color mixer slider on a photo with the original look, the card dropped away under the pointer (owner, 2026-11-08: "the lego block suddenly drops"); the same in Faves.
- **Why:** the Looks card folded its amount (a `Collapse`) while the look was the original, and unfolded it once the look became *Custom*: on the first step of any slider, 40 px more above every card below. The third fault of the kind (a header that grew, cards that loaded late), each fixed where it was seen; UI-STABLE-001 only pressed W and J, never moved a slider.
- **Fix:** the amount is always there, `disabled` with the original (`SliderField disabled`). UI-STABLE-001 also takes the first step of a Faves and a Color mixer slider on a fresh photo; on the old card it reported 40 and 249 px.
- **Rule:** nothing above a control may change size because that control was used: what a first change reveals is there from the start, off. A "nothing jumps" check takes every gesture that starts a change (a key, a slider's first step, a click on a choice), not one kind.

### A press showed nothing in dark, and joined bars lost their hairlines: utilities that outweighed the new ones (FR-099, UI-STATE-009)

- **Area:** ui-blocks, checks
- **Seen:** after buttons were joined into bars (owner, 2026-11-08), a press showed no colour ("I can't tell it was pressed"), the zoom bar had no line between *39 %* and *+*, and the Project bar's lines were gone too; *Before* joined with its menu looked clumsy and went back to two buttons.
- **Why:** `active:bg-pressed` weighs as much as `dark:bg-secondary` and less than `dark:hover:bg-muted`, both later in the CSS, so in dark the press never showed; the owner works in dark. The hairlines were `divide-x`, the right border of each child, and the `border-0` that flattens buttons in a bar took it off every child that is itself a button (the percentage, the Project buttons). Taking the transition off the press to make it visible made it jerky.
- **Fix:** the press is important (`active:bg-pressed!`…), on the fast pace with `ease-enter`; the bar draws its hairlines as a `::before` on each part after the first. UI-STATE-009 holds *Rotate left* down and compares its background with `--primary`; it failed in dark on the old rule.
- **Rule:** a new state on a shared block is checked in the dark theme against its variants' `dark:` and `hover:` utilities (they win on weight or order); a border used as a divider is never also the thing a rule removes. Never run a formatter the project does not have (`npx prettier` rewrote six files; the UI's style is oxlint and the code as written).

### A dialog's words ran under its close button: the header spanned the width the button sits on (FR-099, UI-LAYOUT-022)

- **Area:** ui-blocks, ui-layout, checks
- **Seen:** *Copy settings*' description in Vietnamese nearly touched the red ✕ (owner, 2026-11-08: "check the dialogs").
- **Why:** `DialogContent` places its close button absolutely, 32 px at 16 px from the corner, and `DialogHeader` took the whole width, so any long title or description ran under it; the previews' title row kept exactly the button's 48 px, a gap of 0. No check looked at the close button. The first version of the check also took a file name cut with an ellipsis at its full length, as UI-LAYOUT-018's first version had.
- **Fix:** `DialogHeader` keeps `pr-10` (the button and 8 px), the viewer's title `pr-14`; UI-LAYOUT-022 checks every visible close button against every word of its dialog, cut at its clipping box, with *Copy settings* opened in each run. It failed on the old header (2) and the old title row (12). The same run caught the joined bars: shadcn's joined `ToggleGroupItem` adds `px-2`, which ate *Bão hoà*'s room, and a 1 px border as hairline put words 0.5 px off centre; one `JOINED_BAR` with `::before` hairlines and the segments' own padding fixed both.
- **Rule:** a block that places something absolutely (a close button, a badge) keeps room for it in the block beside it, never in each use; a check that measures words measures them where they are cut.

### A hold on a sheet picked its photo, and the two previews' toolbars drifted apart (FR-096, UI-LAYOUT-023)

- **Area:** ui-blocks, checks
- **Seen:** press and hold, built for the photo preview, was put on the collage sheet's stage; the owner held a sheet and its photo was picked (2026-11-08). Looking at the toolbars, the owner also found the sheet's buttons in other places than the photo's ("the same buttons in the same places").
- **Why:** on a sheet a click picks a cell; the hold's "refuse the next click" was set on release, racing the click, and a gesture that another gesture already owns cannot share its surface (LESSONS 2026-11-07, the crop drag). The sheet's toolbar was grown on its own (crop and turns as one labelled group) while the photo preview's was regrouped, and nothing compared them.
- **Fix:** the sheet keeps its clicks; *Before* in its toolbar is held instead (`HoldOriginalButton`, the chosen photo or the whole sheet, `/sheet/…&plain=`, `SheetView::Plain`). The photo preview's hold now marks the press as a hold when the hold begins. The sheet's toolbar follows the photo's order; UI-LAYOUT-023 compares the two by their groups' names and failed on the old sheet toolbar.
- **Rule:** before putting a gesture on a surface, list what that surface already does with a press, a click and a drag; a flag that must beat a following event is set when the state starts, not on the event before it. Two views with the same tools are compared by a check, not by eye.

## 2026-11-07

### A click on the photo made an undo step named *Crop*, and the white-balance picker never got its click (FR-098, FR-006)

- **Area:** ui-layout, state-cache
- **Seen:** after using the picker (`W`), History showed *Crop*, the picker stayed armed and the white balance did not change.
- **Why:** the drag that moves a photo in its print crop listens on the stage and captures the pointer on any press; it saved the crop on release even when the pointer had not moved, so a plain click wrote the crop (from none to the centre: a step named *Crop*), and the capture kept the click from reaching the picture, where the picker listens.
- **Fix:** a press becomes a crop drag only after 3 px of movement, and only a drag saves; while the picker is armed the crop drag is off (`use-crop-drag.ts`, `preview-dialog.tsx`).
- **Rule:** a gesture that writes (a drag, a click that picks) starts only past a slop and never on a bare click; two gestures on the same surface must turn each other off, not race for the pointer.

### Content from a document takes the app's layout, not the document's (FR-110)

- **Area:** ui-blocks, ui-layout
- **Seen:** the first manual inside the app showed each chapter as one long page of prose on the window's ground, as the website does, and the chapter list ran past its column's edge (owner, 2026-11-07: "style broken; every context follows the style rule").
- **Why:** the Markdown was rendered as a page, with its own spacing and widths, beside an app built from cards; and Radix's `ScrollArea` lays its viewport's content out as a table, which grows to its widest row, so `truncate` never took effect in the list.
- **Fix:** `cardsOf` cuts a chapter into the app's own `SectionCard`s (its opening, each section, each bold-led paragraph and step) in the Settings window's 36 rem column; keys show as `Kbd`, captions as `Hint`. The list's viewport is `block`, as the cards' already was.
- **Rule:** text or pictures brought into the app from a document (the guide, the CHANGELOG) give only their words; the layout is the app's blocks (STYLE_RULE §4). A list in a `ScrollArea` that must truncate sets its viewport's child to `block`.

### A shadcn primitive the app never used brings its own look (FR-110)

- **Area:** ui-blocks
- **Seen:** the manual's search was an `InputGroup` with an icon; it showed two boxes, the group's frame and the set-in `Input` inside it, with a seam after the icon (owner, 2026-11-07: "the text field is broken; see how the other fields do it").
- **Why:** every text field in the app is a plain `Input`, which carries the set-in depth (FR-099). `InputGroup` came from shadcn untouched, so its own frame and the inner field's both drew.
- **Fix:** a plain `Input`, as every other field; `check-lego` now refuses `InputGroup` in the features.
- **Rule:** before a new kind of control, find how the app already does that job (grep the features) and use the same block; a primitive no feature uses yet is unstyled for this app until it is checked in both themes.

### A check that is printed is not a check that gates (docs)

- **Area:** checks
- **Seen:** `check-docs.sh` reported a Markdown problem, and the commit chained after it still went in (`scripts/check-docs.sh | tail -1; git commit …`).
- **Why:** with `;` (and through a pipe), the next command runs whatever the check returned; reading the last line afterwards is too late.
- **Fix:** the extra blank line fixed in the next commit.
- **Rule:** a commit follows its checks with `&&`, never `;` or a pipe: `scripts/check-docs.sh && git commit …` (DOCS_GUIDE §3).

### Two lists drew their rows with two measures (STYLE_RULE §4)

- **Area:** ui-blocks, ui-layout
- **Seen:** the folder list put 8 px between a row's icon and its words, Settings' sections 4 px, with a 14 px icon and smaller words (owner, 2026-11-07: "the room between icon and words is not the same").
- **Why:** the folder list's rows are its own (they drag), and `ListRow` took its gap, icon and text size from the small `Button`; the table in §4 fixed only the room between rows.
- **Fix:** one measure, `ROW_LAYOUT` and `ROW_ICON` in `list-row.tsx`, taken by `ListRow` and by the folder list's rows; the §4 table now gives the row's inside as well.
- **Rule:** a block written twice shares its classes from one constant, and the §4 table states every measure a reader would compare, inside the row as well as between rows.

### A list shown only while a field is empty vanishes after its first use (FR-077)

- **Area:** ui-layout, state-cache
- **Seen:** on a postcard, *Recent addresses* showed once: a click put the address on the card, and the list was gone; on a card that had an address it never showed. Under the address, the two link-styled choices ("Use for 515 postcards without an address", "or for all 517 other postcards…") were cut at the panel's edge (owner, 2026-11-07).
- **Why:** the list was drawn only while the address was empty, so picking from it hid it; the choices were link buttons, which never wrap, and `check-lego` still let this one file use them.
- **Fix:** the addresses are listed on every card as `ListRow`s, the card's own marked; the choices are a `PanelNote` with two buttons, *Use for them* and *Use for all N*, its words wrapping in the panel; the file's `check-lego` exception is gone.
- **Rule:** a list to pick from stays while its pick is shown, marking it, so the user can change it. An exception in `check-lego` is closed the next time its file changes, as its reason promised.

### A field that saves while it is typed hands its drafts to everything that listens (FR-077)

- **Area:** state-cache
- **Seen:** *Recent addresses* held one address five times, each cut at a different place (owner, 2026-11-07).
- **Why:** the address field saves 600 ms after the last key, so the preview follows the text, and the save also remembered the address: every pause in typing added a draft.
- **Fix:** saving no longer remembers; the field calls `remember_postcard_address` when it is left (`CommitInput onDone`), and the start of an address already kept gives way to the whole one, also in a list read from the file (`fr_077_a_draft_of_an_address_gives_way_to_the_whole_one`).
- **Rule:** a live save is a draft. Anything that keeps a history of what was typed (recent items, an undo step's name, a log) listens for the end of typing, not for the save.

### An automatic check covers only what it reads (STYLE_RULE §4)

- **Area:** checks
- **Seen:** a style audit of the whole app (2026-11-07, owner: "STYLE_RULE is the source of truth, all three modes") found about 97 faults `check-lego` passed: a hand-made toggle group in the gallery's toolbar, `accent-white`, `rgb()` shadows, 24 px steppers, a hard-coded `htmlFor`, zoom buttons made `ghost` by an expression, 28 px toolbar buttons, hints that never showed on disabled buttons, cards that grew on the first slider step.
- **Why:** it read only `src/features`, so `app.tsx` and the blocks went unchecked; whole files were exempt for reasons that no longer held (a file gone, a switch no longer in the title bar); its patterns matched literal text only (`variant="ghost"`, not `variant={on ? 'ghost' : …}`), and one used `\b` before `rgb(`, which never matches after `_` in a Tailwind class (`shadow-[…_rgb(…)]`): the probe proved it before it was trusted.
- **Fix:** the shared blocks fixed once (ToolbarButton 32 × 32 with its hint on a wrapper, `text-xs` and 16 px icons in small buttons, `ROW_HOVER`, `StageNav`, `SectionCard onToggle`, `ReportButton`, `HistoryButtons`, `outside-dim`), each mode moved onto them, and `check-lego` reads `app.tsx` and the blocks, drops the stale exemptions and refuses hand-written colours, icon buttons under 32 px, hard-coded `htmlFor` and ghost or link by expression; each new rule shown to fail on a probe file first.
- **Rule:** a check is listed with what it reads. When a fault passes it, widen what it reads before adding a pattern, and prove every pattern fails on the old code.

### A row added above a stage takes its height from whatever sized the picture (FR-035)

- **Area:** ui-layout
- **Seen:** after the sheet preview's tools moved into a toolbar row above the stage, a square 10 × 10 sheet ran past the stage's foot: its bottom and the chosen photo's outline were cut (owner, 2026-11-07: "you did not check the bug when choosing a size").
- **Why:** the sheet's image is capped by a height written for the dialog without a toolbar (`90vh − 4rem`, the stage's padding only); the new 64 px row and its line came out of the stage, not out of that number. A landscape sheet still fit, so only a tall or square one showed it.
- **Fix:** the cap takes the toolbar row too (`calc(90vh − 4rem − var(--spacing-header) − 1px)`).
- **Rule:** after changing what surrounds a stage (a toolbar, a header, a strip), open it with every shape it shows (landscape, portrait, square, a postcard) and check the picture's four edges; a size written as a calc names every part it subtracts.

### A flex child that holds a sentence needs `min-w-0` (FR-043)

- **Area:** ui-layout, checks
- **Seen:** with a long custom print size chosen ("Demo · 100 × 100 cm · 1:1"), the red delete button beside the size was pushed 27 px out of the "Khổ tấm in" card (owner, 2026-11-07).
- **Why:** shadcn's `SelectTrigger` is `whitespace-nowrap` with no `min-w-0`: a flex item's minimum width is its content, so the trigger would not shrink, and its `line-clamp` never cut anything. The demo recording had no custom size, so no check ever drew that row.
- **Fix:** `SelectTrigger` and its value are `min-w-0`, the chosen custom size's name is the trigger's hint, and a stress fixture (a long custom size chosen) opens the row in every run; `UI-LAYOUT-001` caught it before the fix.
- **Rule:** an element that holds words in a flex row gets `min-w-0`, or it pushes its neighbours out. A state the recording lacks gets a fixture, or no check sees it.

### A checker's own faults look like the app's (UI_TESTS)

- **Area:** checks
- **Seen:** the first run of the UI tests reported 1,361 overlaps, a WebKit timeout in the manual, 11.9 px gaps and a pixel difference of 7 % between two runs of the same build.
- **Why:** overlaps counted controls under an open dialog or scrolled out of their panel; `settle` waited for lazy pictures WebKit never starts; WebKit lays out in fractions of a pixel; the panel's scroll position differed between runs.
- **Fix:** a control counts only where a click reaches it (on top at its centre, inside every box that clips it), within one layer; lazy pictures out of view are not waited for; measures are whole pixels; every scrolling box is at its top before a picture is taken; and an approved set is compared with a second run before it is trusted.
- **Rule:** a new detector is run twice on an unchanged build and every report of it is read before it is believed; a check that cannot fail proves nothing, and one that fails on nothing is as useless.

### A check that runs only in CI is met only at release (SECURITY.md §7)

- **Area:** checks, release-ci
- **Seen:** v0.13.2's release stopped in CI's security job: "dangerous DOM API found" in `manual-text.tsx`, a comment that said the manual uses no `innerHTML`.
- **Why:** the job greps the words themselves in every `.ts`/`.tsx` of `ui/src`, comments included, and nothing local ran the same grep, so the first run of it was the release.
- **Fix:** the comment says "no HTML from text"; `check-lego` (`npm run lint`) runs CI's grep on every file before each commit.
- **Rule:** every check CI runs on the code also runs in a local command before a push; when one fails only in CI, its twin goes into the local checks in the fix's commit.

### A table in linear light is coarse where the eye is fine (FR-088)

- **Area:** image-colour, measure
- **Seen:** RAW shadows had bands of three or four 8-bit levels (RESULT §28's "gaps"), lifted or not.
- **Why:** the tone curve's 4,096 bins are even in linear light over 0–4, so one bin near black spans about three output levels, and each pixel read its bin alone.
- **Fix:** read the curve between its two nearest bins (`Curve::at`); a dark ramp in a test failed with steps of 4 on the old code first.
- **Rule:** a lookup table indexed in linear light is interpolated, or indexed in an encoded domain; work out how many output levels one bin spans near black before trusting it, and measure the gaps before and after.

### A new block copied from an old dialog missed the depth every control has (FR-079, FR-099)

- **Area:** ui-blocks
- **Seen:** the Looks card's tiles were flat bordered boxes with a ring when chosen, beside raised buttons and cards (owner, 2026-11-07: "did the list of looks forget the raised style?").
- **Why:** `LookTile` was written from the clock-match dialog's thumbnail grid, made before FR-099 gave every control its depth; the measurement checks sizes and gaps, not depth.
- **Fix:** the tile takes the outline button's classes (`raised`, the lip, darker under the pointer), the chosen one `primary` and `pressed-in`, as every chosen choice.
- **Rule:** a new block that the user presses copies a current button's look (STYLE_RULE §4 "Depth"), never an older component's; a chosen choice is the theme's colour pressed in, everywhere.

### The colour cards jumped on their own: a list and a look loaded after every mount (FR-079)

- **Area:** ui-layout, state-cache
- **Seen:** the colour cards under the Looks card (Faves, the folded Tools) sometimes jumped with nothing touched (owner, 2026-11-07).
- **Why:** two loads after each mount. The Looks grid started empty and grew three rows once `list_looks` answered, pushing every card below it; and `PhotoLookCards` drew nothing until `get_photo_look` answered, so the whole column below it went up and came back. Both ran again whenever the cards mounted again: a tab switched (Edit ↔ Print), a sheet's photo picked or let go (two branches of the tree), a preview reopened. `useLiveQuery` keeps the last answer within one mount, not across mounts.
- **Fix:** the last list of looks and the last look of each photo or sheet are kept by their modules (bounded, 256 looks), the first frame of a new mount drawn from them, Rust's answer replacing it.
- **Rule:** a card whose height depends on an answer from Rust starts from the last answer it had, also after a remount; check every way it can mount again (tabs, picks, branches, reopening), not only the first opening.

### A new requirement shipped while an older one for the same thing stayed "Not Started" (FR-081, FR-109)

- **Area:** docs, spec-request
- **Seen:** STATUS still said FR-081 "A welcome screen on the first launch: Not Started" after the welcome had shipped in v0.13.1 as FR-109 (owner, 2026-11-07: "this is done, why not updated?").
- **Why:** FR-109 was written as a new requirement from the owner's new words, and nobody searched the PRD for one that already covered the same screen; the two rows never met.
- **Fix:** FR-081 is *In Progress*, its welcome pointed at FR-109, its own part (picking the cards, with FR-080) left to do; both IDs kept.
- **Rule:** before writing a new FR, and again when one is done, search the PRD and STATUS for the same feature in other words (`grep -n -i` on its main nouns); an older FR it covers gets its row changed in the same commit.

## 2026-11-06

### The v0.13.0 release stopped on its AppStream check: a validator older than the spec we wrote to (FR-099, release)

- **Area:** release-ci, checks
- **Seen:** the push of `chore(release): v0.13.0` failed CI on `ubuntu-22.04` in *AppStream metadata*: `appstreamcli validate` found `<developer>` unknown and the `vcs-browser` and `contribute` URL types invalid. Nothing was published; the Pages build went out on its own.
- **Why:** the metainfo followed today's AppStream spec (1.0), but the runner's `appstream` is 0.15.2, Ubuntu 22.04's, and it fails on warnings. The file was checked with `xmllint` only, because `appstreamcli` is not on the Mac, so the validator first ran on the release push.
- **Fix:** `<developer_name>` and only the URL types 0.15 knows (homepage, bugtracker); the workflow started again by hand, the version unchanged.
- **Rule:** metainfo uses the tags of the oldest AppStream we support (0.15, Ubuntu 22.04). A file only CI can validate is pushed and checked green before the release commit, never first with it.

### Words in shared rows spilled into their padding: measured by the box, not by the text (FR-099, UI)

- **Area:** ui-layout, text-i18n, checks
- **Seen:** the owner saw *Không RAW* touch its segment's edges; the new `MEASURE=1` overflow check found the same in 15 places across both languages (*Thành phố*, *+ tên nước*, *One colour*, *City, country*, the date formats, *Retro orange*), yet a first version of the check reported only two, and changing the padding seemed to change nothing.
- **Why:** a segment shares its row (`flex-1`, 74 px of an 18 rem panel for three choices) and centres its words; with 10 px of padding a side it had 54 px for text that was 56 to 65 px wide. Centred text spills over both sides, but `scrollWidth` counts only one, so a check built on it saw a 2 px fault where the words had lost 11.
- **Fix:** the check measures the content's own width (a `Range` over it) against the room inside the padding; shared segments keep 4 px a side (`SegmentedToggle`, `SwatchToggle` 6 px beside its swatch), dates set mono a size smaller, and the English place formats say *+ code* and *+ country* as the Vietnamese do.
- **Rule:** an overflow check compares what is drawn (a range's rect) with the room inside the padding, never `scrollWidth` alone; a fixed-width row of words is measured in both languages at the narrowest panel before it is kept.

### One style change took a sweep of twenty files: buttons and rows written by hand (FR-099, UI)

- **Area:** ui-blocks, checks
- **Seen:** making remove buttons red, then reset buttons, then the chosen rows of menus and dropdowns meant editing the same classes in about twenty files each time, and some were missed (the compare menu, the dropdown's checked item, the estimate pill); the owner: "too many buttons are fragmented, debugging and refactoring is painful; that is why I said every button must be reused, one class".
- **Why:** each place wrote `<Button variant=… className=…>` with its icon and its chosen state itself, so a meaning (remove, reset, chosen) had no single home.
- **Fix:** `RemoveButton` and `ResetButton` (`components/forms/danger-button.tsx`) and `ListRow` with `CHOSEN_ROW` (`components/forms/list-row.tsx`) hold the look; `check-lego` refuses a hand-made red button, a remove or reset icon in a plain `<Button>`, and `row-chosen` outside the block.
- **Rule:** a button or row with a meaning is a block before its second use, and a check keeps hand-made copies out; a style change is then one edit.

### A card's header grew when a slider moved: a primitive made taller, its containers not measured again (FR-099, UI)

- **Area:** ui-layout, ui-blocks
- **Seen:** moving a slider in *Basic* made the card's header jump taller, as its reset button and *edited 1* appeared (owner: "no one adjusts a slider that blinks, this is not a DJ desk").
- **Why:** the header was `min-h-11` with 8 px padding. While icon buttons were 28 px it held them inside 44 px; the same afternoon every button became 32 px (one height for all controls), so a header with a reset needed 48 px, and the reset only shows after the first change.
- **Fix:** the header is a fixed `h-11` without vertical padding; what its action slot holds never resizes it.
- **Rule:** a box that holds something that comes and goes (a reset, a note, a badge) has a fixed size, never `min-h` plus padding; a change to a primitive's size is followed by a look at every container that holds it, in its shown and hidden states.

### Sliders all but vanished in the dark theme: a set-in track checked only in light (FR-099, UI)

- **Area:** ui-blocks
- **Seen:** in dark, the sliders' tracks were nearly black on the dark card; only the white thumbs showed where a slider was (owner's screenshot).
- **Why:** the track was `bg-muted` with the `sunken` shadow, tuned on the light board; in dark, `muted` is a few steps from `card` and the inner shadow darkens it further.
- **Fix:** in dark the track is a light brown, the accent mixed into the card.
- **Rule:** every set-in control (track, field, switch) is looked at in both themes beside its card, and is told apart from the card by its colour, not by its shadow alone.

### Remove buttons in four styles: a meaning with no rule of its own (FR-099, UI)

- **Area:** ui-blocks, checks
- **Seen:** *Clear all filters* was a plain ghost button, *Clear cache* an outline one, a folder tab's ✕ a faint red one: the owner asked twice for one red style everywhere, Settings included.
- **Why:** each button took the variant of its neighbours, since nothing said that removing has its own look.
- **Fix:** one `destructive` variant (deep red, white ink, burgundy lip) for every button that deletes, clears, removes or stops, and a `check-lego` rule that fails on a ✕ or bin button that is not red.
- **Rule:** a meaning that recurs (remove, pressed, chosen) gets one variant and a check, written when the second case appears, not after the owner finds the third.

### "Like Lightroom's export" built as Lightroom's frame only (FR-093)

- **Area:** spec-request
- **Seen:** the export dialog had Lightroom's layout, but no subfolder, no file naming, no choice for existing files or metadata; the owner: "I told you to look at Lightroom's export, did you forget?"
- **Why:** the reference was read for its layout; its sections were not listed one by one, so the missing ones were never decided.
- **Fix:** the plan lists every Lightroom section with built, later or never; the missing ones are built in v0.13.0, output sharpening later.
- **Rule:** when the owner says "like X", list every section of X in the plan, each marked built, later or never, before building.

### *New project* dropped every folder without asking: an untitled session lost its unsaved flag on restart (FR-023)

- **Area:** state-cache
- **Seen:** the owner pressed *New project* on an untitled project with two folders (518 photos, edits on 42) and everything went, with no *Save changes?* question.
- **Why:** the session file records the document block (path and unsaved flag) only for a saved document (`save_project` maps `path` to `DocumentRef`); an untitled one is written with none. At launch, `restore_session` read the missing block as "not edited", so after any restart the untitled work looked saved, and *New* replaced it at once. The dev app restarts often, so the owner hit it the first day.
- **Recovery:** the atomic write keeps the previous session as `session.fotollection.bak`; copying it back over `session.fotollection` with the app closed brought the folders and edits back. Copy the `.bak` aside first: the next autosave overwrites it.
- **Fix:** `document::restored_edited`: an untitled session with photos is unsaved after a restore, a saved document keeps its flag; a test fails on the old rule. *New* also asks for a name first.
- **Rule:** a flag that guards against losing work is derived from what would be lost (an untitled project holding photos), not only from a flag that a restart may drop; anything that replaces the library is tried after a restart, not only in one run.

### The export line pushed the whole panel past the window: `truncate` without a width (FR-093, UI)

- **Area:** ui-layout, text-i18n
- **Seen:** the panel's new one-line export summary (*In ảnh · Một thư mục · chất lượng 95 · Chọn nơi lưu*) ran past the window's right edge, and took the estimate and the *Export* button with it (owner's screenshot).
- **Why:** `truncate` sets `white-space: nowrap` and an ellipsis, but a `<button>` sizes to its content; with no width of its own the long line widened its column instead of being cut.
- **Fix:** `w-full min-w-0` on the line, so it takes the panel's width and the ellipsis shows.
- **Rule:** `truncate` always comes with a width it can be cut to (`w-full min-w-0`, or `min-w-0 flex-1` in a row); a new one-line summary is looked at in Vietnamese with the longest folder name before it is kept.

### Vietnamese marks touched the line above: a new face, the old line heights (FR-099, UI)

- **Area:** text-i18n, ui-layout
- **Seen:** with Be Vietnam Pro, the owner found small Vietnamese text crowded: stacked marks (*ấ*, *ộ*) touched the line above and each other.
- **Why:** labels (`Label`) and dialog titles kept shadcn's `leading-none`, and `text-xs` had Tailwind's 1.33 lines; Geist hid it with its lower marks, Be Vietnam Pro's taller ones need about half a line above the letter.
- **Fix:** `text-xs` and `text-sm` at 1.5 lines in the theme, `leading-snug` for labels and dialog titles, no `leading-none` on text that can hold marks.
- **Rule:** a change of face is checked on Vietnamese at its smallest size, two lines deep, before it is kept (STYLE_RULE §4, "Room for Vietnamese marks").

### The toolbar was cut off in the full-window layout: a column added, the row not measured again (FR-095, UI)

- **Area:** ui-layout, text-i18n
- **Seen:** in the full-window layout the preview's toolbar lost its last buttons past the inspector, and the zoom read *Vừa khung* on two lines, off centre (owner's screenshots, v0.12.0 development).
- **Why:** the left column (18 rem) was added beside the 24 rem inspector, leaving the stage column about 508 px at the 1180 px minimum; the toolbar needs about 660. The row was measured once, in the dialog layout, before the column existed. The zoom showed a word (*Fit*, *Vừa khung*) in a 56 px box.
- **Fix:** v0.13.0 brings the inspector to 18 rem as every panel, shows zoom as a percentage only, moves the count to the filmstrip's label and makes the row a container that drops the zoom buttons when narrow; `MEASURE=1` gains a check for any row or label wider than its box.
- **Rule:** a new column or control re-measures every row it shares, at 1180 px and in Vietnamese, before it is kept; a fixed box never holds a word (STYLE_RULE §4, "Icons first").

### Zoom showed a portrait photo sideways: two ways to the full image, one forgot to turn it (FR-057, v0.11.2)

- **Area:** state-cache, checks
- **Seen:** the owner zoomed into a portrait GX9 photo in the compare view: both halves showed the sharp part turned a quarter and stretched. The same happens in the single view; it shipped in v0.11.0 and v0.11.1.
- **Why:** the full-resolution image reaches the zoom by two paths. `decode_source` decodes the file and turns it upright (`apply_orientation`) before keeping it for zoom; `full_source`, used when nothing is kept, decoded it and did not turn it. Before v0.11.0 every preview went through `decode_source`, so the second path never ran for the photo on screen. Instant previews (FR-091) open a photo from its standard preview on disk, which keeps no full image, so zoom took the path that had never been right. No test zoomed a turned photo with an empty cache.
- **Fix:** `full_source` turns the decoded image as `decode_source` does. A test zooms a turned photo with nothing kept and fails without the fix.
- **Rule:** when a value can be made in two places, make it in one function; when a new path (a cache, a file on disk) skips the old one, test every consumer with the cache empty, not only after the old path has filled it.

### "Vừa khung" outgrew its segment in the Navigator: words where an icon belonged (FR-095, UI)

- **Area:** ui-layout, text-i18n
- **Seen:** the Navigator's four zoom choices in an 18 rem column: *Vừa khung* ran past both edges of its segment in Vietnamese, while English *Fit* fitted. The same kind of fault as the toolbar's third filter, the label hidden by `@3xl` and the settings buttons too long.
- **Why:** a segment's width is the column's quarter, fixed; the label was chosen in English and never measured in the longer language, and `MEASURE=1` does not yet look for text wider than its box.
- **Fix:** *Fit* and *Fill* are icons (`Scan`, as the zoom buttons', and `Expand`) with their words as the hint; *1:1* and *2:1* stay, short in any language.
- **Rule:** icons first, words as the hint, in any control whose room is fixed (STYLE_RULE §4, "Icons first"); a label that stays is measured in Vietnamese. `MEASURE=1` gains a check for a control whose text is wider than its box (session 7 of v0.12.0).

### Memory state needs one owner, an epoch and one way in: the audit of FR-091 (v0.11.1)

- **Area:** state-cache, rust-concurrency
- **Seen:** an audit of v0.11.0's preview memory, read line by line, found no crash but eleven ways it could keep the wrong thing: a develop that ends after *Open* stored its pixels under an id the new library gives another photo; a prefetch became "the newest" and pushed out the photo on screen; every prefetch started a thread of its own, and old ones kept developing RAWs; the background pass and the photo on screen could make the same photo at once into one shared `.part`; the disk limit held only after a whole pass, and then dropped new thumbnails before old previews; a develop with no priority set went first by default.
- **Why:** each cache was written for one caller (the photo on screen) and then reached by three more (the pass, the prefetch, the collage grid), and nothing said who owns an entry, when it stops being valid, or which caller may evict which.
- **Fix:** `clear` bumps an epoch checked under the lock before every insert; `Keep::{No, Behind, Shown}` says where a caller's image goes; one prefetch worker with a queue the latest request replaces; an in-flight set that background work skips (the photo on screen never waits: it runs on a rayon pool); a still-wanted check once a develop's turn comes; previews pruned first, every 100 during the pass; a version in the preview's file name; `Background` unless marked. Each fix has a test that fails without it (checked by removing the fix).
- **Rule:** state kept in memory names its owner, its bound in bytes, what empties it and who may evict whom, in its doc comment, and every cache reachable from more than one caller gets a test per caller. From a pool thread, never wait for work in flight: skip it, or re-check after the wait you already have.

### The measurement caught what the type checker could not (FR-086, UI)

- **Area:** checks, ui-layout
- **Seen:** the Settings window looked right in the dev app, the type check and `check-lego` passed, yet `MEASURE=1` stopped on a page error in its *Memory & cache* section ("maximumFractionDigits value is out of range") and reported a field gap of −2 px in the Pro panel and the photo preview.
- **Why:** `formatMemory` passed `formatNumber` its two digit counts the wrong way round (0, 1): legal types, a range error only when `Intl.NumberFormat` runs. And the slider's wider press area (FR-079, 2026-11-05) was made with `-my-2 py-2`, a negative margin that moved its box over the label above it: nothing moved on screen, but the block owned a margin, which the lego rule forbids.
- **Fix:** the arguments in order; the press area is a `::before` reaching 8 px above and below the track, so the slider's box is what it was.
- **Rule:** run `MEASURE=1` on every UI change before calling it done, in both languages and themes (the `style-audit` skill): it renders every place for real and fails on page errors and on any measure off the table. A wider hit area is a pseudo-element, never a margin.

### A wait inside a pool's job: the preview pass and the best-shot analysis hung each other (FR-091, FR-041)

- **Area:** rust-concurrency
- **Seen:** the screenshot build's best-shot recording stopped for 20 minutes at 0 % CPU, on the v0.11.0 candidate. `sample` showed a background-pool thread inside the analysis's `par_iter`, which had taken up a photo of the standard-preview pass, asleep in its "wait while a job runs" loop.
- **Why:** `warm_standard_previews` ran its photos with `par_iter` on the background pool and, in each one, slept while any job (an export, an analysis) was registered. The analysis runs on the same pool; a rayon thread waiting for its own parallel work runs other jobs of its pool meanwhile, so the analysis's thread ran a preview photo that waited for the analysis to end, which waited for that thread. The rule of 2026-11-03 and 2026-11-05 again, in a new form: a wait inside a pool's job.
- **Fix:** the pass runs one photo at a time on the plain thread that made the thumbnails, never on a pool; the wait for jobs is outside any pool. Caught before v0.11.0 was published: its release run was cancelled and started again with the fix.
- **Rule:** never block or sleep inside a job of a rayon pool, whatever it waits for; a loop that waits belongs to a plain thread. When the work also needs parallelism, give it a pool no one it waits for uses.

## 2026-11-05

### The dev app was slower than the release for a reason of its own: our crates unoptimized (tooling, FR-091)

- **Area:** resources-tooling, measure
- **Seen:** while chasing the spinner, a temporary `DEBUG-hang` log in `protocol.rs` showed each RAW preview taking 1.8 s, one 5.3 s, in the dev app; `measure_preview` gave 0.4 s for the same file in release.
- **Why:** `Cargo.toml` optimizes dependencies in dev (`[profile.dev.package."*"]`) and `fotollection-core` by name, but `"*"` does not cover the workspace's own members: `rawcore`, `rawlgpl` and `oscodec` ran unoptimized, and the RAW develop lives there.
- **Fix:** `opt-level = 3` for the three in the dev profile (DEVELOPMENT §4.1).
- **Rule:** before judging a speed in the dev app, compare with a release measurement; a new workspace crate with hot loops gets its own dev profile line.

### Callers waiting on a pool can starve the work they wait for: the export estimate hung every RAW (FR-016, FR-053)

- **Area:** rust-concurrency
- **Seen:** in v0.10.0 the owner moved to the next RAW while one was loading, closed the preview and opened a RAW again: the spinner turned for good, and so did every RAW after it. `sample` on the running app showed all eight threads of rayon's global pool in `raw::one_at_a_time`, each waiting for a develop thread, and the develop holding `DEVELOP` waiting for its own `par_iter` work, with the CPU idle.
- **Why:** the preview asks for the export's estimate of the photo shown (FR-053), and the estimate encodes its samples with `par_iter` on the global pool; for a RAW, each sample develops in full. A caller in `one_at_a_time` waits in `join`, which lends its thread to nothing. The develop's own parallel work also went to the global pool, so once every thread of it waited for `DEVELOP` (two or three estimates queued while browsing), the develop holding the lock had no thread left and never ended. The 2026-11-03 fix (a plain thread for the develop) only covered a thread waiting for itself.
- **Fix:** the develop's parallel work runs on a pool of its own (`raw::develop_pool`), used only under `DEVELOP`, so the holder always has its threads whoever waits. Test `develops_asked_from_the_whole_global_pool_all_finish` asks twice as many develops as the global pool has threads from inside it; it hung on the old code (30 s timeout) and passes in 0.01 s.
- **Rule:** work that runs behind a lock gets threads nobody waiting for that lock can hold: its own pool, not the one its callers block. When the app hangs, `sample <pid>` first: it names every thread's wait in one look.

### The spinner that waited for a load nobody watched (FR-057, FR-016)

- **Area:** state-cache, rust-concurrency
- **Seen:** with the develop's hang fixed, the owner opened a RAW again and its spinner turned for good. `sample` showed every Rust thread idle and no request in flight: Rust had answered all it was asked, so the stage never asked for this photo.
- **Why:** `useShownSrc` loads one render at a time, so a slider's drag cannot start a request per frame. It also made **another photo** wait for the old photo's load, and it held that load only through the `Image`'s own handlers. A RAW still developing kept the next photo waiting; and an `Image` nobody references can be collected by WebKit before its `load` fires (the likeliest cause; it was not caught in the act), after which `loading` stayed set for good, so every photo after it waited in that dialog, which stays mounted while closed.
- **Fix:** the loading image is kept in a ref; another photo lets the old load go and starts at once (only renders of the same photo wait for each other); a closed dialog lets go of its load. Not covered by a test (the UI has no unit tests yet): checked by the owner in the dev app.
- **Rule:** when the UI waits for Rust, `sample` the app first: idle threads with a spinner mean the request was never sent. Keep a reference to every `Image` you wait on, and never make one photo's load wait for another's.

### Two locks taken in both orders: found by a sweep, not yet seen hanging (FR-031, FR-023)

- **Area:** rust-concurrency
- **Seen:** after the hang above, the owner asked whether others like it were left. A script listed every function taking two of `AppState`'s locks and the order it takes them in; each pair taken in both orders was read to see whether both guards are held at once.
- **Why:** `analyze_library` holds `analyses` while it reads `library`, and `borrow_and_apply` held a read of `library` while it took `analyses`. `install_settings` held `frame` for writing while it read `settings` and `ui`, and `save_settings` holds reads of all three, `settings` first. Two reads of an `RwLock` share it, but std's `RwLock` lets no new reader in while a writer waits, so a third thread writing (a rating, a slider) closes the circle and the three wait for good.
- **Fix:** `borrow_and_apply` lets the library go before it takes `analyses`; `install_settings` reads `settings` and `ui` before it takes `frame`. Every other pair that is held at once is taken in one order: `document_lock` → `library` → `pending` → `document`; `library` → `analyses`; `settings` → `frame` → `ui`; `running` → `busy` / `live` in the camera.
- **Rule:** hold one lock at a time where you can (read what you need, let it go, take the next); where two must be held together, take them in the order above. A read lock is no exception: a waiting writer turns it into a wait.

### A slider's knob reaches 7 px past its track: a 4 px inset clipped it (UI)

- **Area:** ui-layout
- **Seen:** the owner found the last slider of Faves' *More* section cut at the bottom while hovered, just above the *Less* button.
- **Why:** `Collapse` clips its content to animate its height, and kept 4 px around it for focus rings. A slider's 12 px knob is absolutely placed on a 4 px track, so it adds no height to the row; with its 3 px hover ring it reaches 7 px below the track.
- **Fix:** the inset is 8 px (`-m-2 p-2`, which cancel, so nothing moves).
- **Rule:** a container that clips leaves room for what its blocks draw outside their own box (rings, knobs, shadows); check the last block of every clipping container with its hover and focus states on.

### A score on block averages chose the wrong camera fit (FR-072)

- **Area:** measure, image-colour
- **Seen:** "Like the camera's JPEG" picked three curves for the R10 and the A7 III, which then sat further from the camera's JPEG (4.76 and 4.44 against 4.42 and 3.29 in ΔE2000).
- **Why:** the two fits were scored on 48 × 32 block averages with CIE76: a fit can match every block's mean and still miss the colours inside it, and CIE76 weighs saturated colours too much.
- **Fix:** score pixel by pixel on a 480 px copy, ΔE2000 against the JPEG averaged down to it; all seven Bayer samples now pick the fit the full-size measurement prefers.
- **Rule:** a selector must agree with the measurement it stands in for: check its picks against the full measurement on every sample before trusting it.

### A build beside the editor ran the Mac out of memory (tooling, 2026-11-05)

- **Area:** resources-tooling
- **Seen:** a release build of the examples, then a measurement of 24 MP RAW files, ended with the process killed (exit 137) and the machine restarting; the scratch folder in `/tmp` went with it, the RAW samples included.
- **Why:** the editor's own tools held about 5 GB (rust-analyzer 1.9 GB, the C/C++ extension 1 GB, VS Code's helpers), the swap was nearly full, and cargo built on every core while a develop held a 24 MP image several times over.
- **Rule:** when `scripts/resources.sh` shows little free memory, build with `CARGO_BUILD_JOBS=4`, never run the dev app beside a build or a test, measure large files one at a time, and keep anything worth keeping outside `/tmp`.

### A label that hides leaves its icon off centre; a size read from a whole file (FR-035, UI)

- **Area:** ui-layout, ui-blocks, measure
- **Seen:** the owner found the toolbar's Auto turn, Revert and Select icons a little off centre, and Auto turn 3–5 s late on 518 photos.
- **Why:** each button set its icon as `data-icon="inline-start"`, which gives the button 6 px of padding on the left and 10 on the right for a label; below the `@3xl` width the label hides and the icon sits 2 px left of centre. And Auto turn asked every photo's size by reading the whole file, 4.4 GB for the trip's folder, one file after another: 3.7 s.
- **Fix:** `ToolbarButton` (components/forms): a square button with the icon centred when the label hides, the label's padding only when it shows, a spinner while its work runs; `check-lego` refuses a hand-hidden label, and `MEASURE=1` measures every icon-only button (it failed on the old code at 2 px). The size reads the first megabyte (0.4 s for the folder).
- **Rule:** an icon-only state of a button is a layout of its own: measure it (`MEASURE=1`), do not trust padding written for the labelled one. Before reading a file to learn one fact, check how much of the file that fact needs.

### Two readers make up the end of a RAW file cut short (FR-016, FR-072)

- **Area:** decode-third-party, checks
- **Seen:** testing damaged copies of the owner's GX9 files, a RW2 cut to 10 % previewed and exported "fine": macOS's ImageIO filled the missing 90 % with coloured stripes. Then a CR2 cut to 20 % developed through our own path with diagonal stripes: rawler's CR2 reader reads on past the end without an error.
- **Why:** both readers treat missing data as data. On a Mac, Panasonic and Olympus go to ImageIO first (for its lens correction), and any format reaches it when our develop fails; since session 16, CR2 also goes through rawler's reader first, where before it went to ImageIO, which refuses that file.
- **Fix:** `rawcore::cut_short` (every strip and tile must end inside the file) before any develop, and `raw::intact` (rawler or our DNG reader reads the sensor data through) before the system's codec; a test cuts each CC0 sample to 40 % and expects the chain to refuse it, and failed on the old code for the CR2.
- **Rule:** a decoder's "ok" on a damaged file is not trusted: make damaged copies of a good file (cut at several points, inside and past its image data, flipped, overwritten) and look at what comes out, through every reader the chain can fall back to. Where the image data ends depends on the format: a CR2's ends at half the file, so a test that cuts at 60 % proves nothing.

### A method's name is not a result: RCD's own step scored worse here (FR-072)

- **Area:** measure, image-colour
- **Seen:** the plan said "RCD"; written from its description, its ratio-corrected green was the weakest of three variants on the zone plate (15.3 dB against Malvar's 17.3) and second on the Siemens star.
- **Why:** a published method is tuned for its authors' pipeline and test images; on ours (balanced before demosaicing, these charts), a Laplacian-corrected estimate per side, weighted by gradient, did better (star 37.9 dB, colour edges 10.4).
- **Fix:** the variant the charts kept, with RCD's direction decision, named `directional` and described as what it is, in the code and the docs.
- **Rule:** score every variant of a step on the charts before naming it in a plan, a doc or the website; ship the measured one under an honest name, and state any score that got worse.

### A score against the camera's JPEG mixes the develop and the fit (FR-072)

- **Area:** measure, image-colour
- **Seen:** once our develop took every Bayer format, three samples were further from the camera's JPEG than rawler's develop (D750 2.26 against 1.18), though the S5's greys were more neutral.
- **Why:** each path fits its own tone to the embedded JPEG: rawler's with three curves, ours with one curve and a matrix. The score measured both steps at once.
- **Fix:** none needed in the develop: finished with rawler's fit, ours scored at least as well on every sample tried. The fit is chosen per file in session 17.
- **Rule:** when a pipeline gets worse against a reference, swap one stage at a time between the old and the new path before changing either. The samples folder can hold folders too: a test that walks it skips anything that is not a file.

### A feature built for one photo must be checked in Collage mode (owner, 2026-11-05)

- **Area:** spec-request, print-post, checks
- **Seen:** in Collage mode the colour sliders seemed to change only the second photo of a sheet, and they stayed on screen with no photo picked.
- **Why:** the Collage panel and the sheet's preview edited the shared look, built for the gallery; a photo with a look of its own (set in its preview) ignores the shared one, so only the other photo moved. The panel had no "no photo picked" state at all.
- **Rule:** every change from now on is checked against Collage mode too: two photos to a sheet, each with its own edits; what the picked cell means; what shows when none is picked; the sheet's preview as well as the panel; postcards. DOCS_GUIDE's checklist names it.

### A code commit without docs slipped through the local check (docs)

- **Area:** docs, checks
- **Seen:** after the v0.9.9 push, the `docs-with-code` workflow failed on 9b0d846 (the badges' centring), which changed two UI files and no doc; it was not the last commit, and the release itself was not blocked.
- **Why:** `scripts/check-docs.sh` runs `check-docs-with-code.sh` on the working tree or the last commit only; CI checks every pushed commit.
- **Rule:** before a push, run `scripts/check-docs-with-code.sh origin/main..HEAD`, as CI does; a fix too small for a doc row still gets its line in the CHANGELOG, or `[no-docs]` with a reason in its message.

### A third filter did not fit the toolbar (UI)

- **Area:** ui-layout, text-i18n, checks
- **Seen:** a third dropdown (RAW or not) was hidden under the right-hand panel at the minimum window, 141–186 px short; nothing reported it, and `check-lego` missed the toolbar's small selects because their props span several lines.
- **Why:** the toolbar has a floor (STYLE_RULE §4), and two dropdowns already filled it.
- **Rule:** measure a new toolbar control at `minWidth` in both languages before keeping it; group filters behind one **Filters** button. `check-lego` reads one line at a time: a rule about a JSX prop must allow for props written on several lines.

### Capitals in a badge sit high (UI)

- **Area:** ui-layout, measure
- **Seen:** the RAW and JPEG badges looked a little high; the first fix (`pt-px`) moved the letters higher still.
- **Why:** flexbox centres the line box, and capitals have no descenders, so the letters sit in its upper part. `pt-px` lowered the top padding from 2 px to 1 px, which lifts the line.
- **Rule:** centre capitals on the letters: a one-line-high box (`leading-none`) lowered 1 px (`pt-px pb-0`). Check by counting the pixels between the letters and the border on a zoomed screenshot (here 38 / 51 px at 8× before, 46 / 43 after), never by eye alone.

### Top-level keys of settings.json are snake_case (tests)

- **Area:** state-cache, checks
- **Seen:** a v13 fixture written with `"recentAddresses"` would not load ("unknown field").
- **Why:** inside `render`, `frame` and `ui` the keys are camelCase, but the file's own top-level keys (`schema_version`, `recent_addresses`) are snake_case, and unknown fields are refused.
- **Rule:** write a fixture by saving one from the code, or copy the previous fixture; never type a key from the docs' example.

### A preview that restarts on every step never lands during a drag (FR-079)

- **Area:** measure, state-cache
- **Seen:** dragging a colour slider, the preview hardly moved, then jumped when the drag ended; the owner compared it with Lightroom.
- **Why:** three costs on every step. The webview started a new image for each new URL and dropped the one still loading, so with a step every 16 ms and a render of 20–40 ms none finished; Rust resized the photo again although only the look changed; and the main thread wrote `settings.json` with an fsync.
- **Rule:** a live view loads one image at a time and the newest next (`use-shown-src.ts`); what a gesture does not change is kept between its steps (`PreviewCache::resized`); a file written for a setting is written off the main thread, coalesced, and flushed on quit. Measure one step of the gesture (`measure_preview LOOK_DRAG=1`) before and after.

## 2026-11-04

### Two kinds of tooltip, and only one knew about the Windows title bar (FR-052)

- **Area:** ui-blocks, release-ci
- **Seen:** on Windows, the tooltip of *Crop* in the preview ran under the app's own title bar; on macOS it looked right.
- **Why:** STYLE_RULE asks for one hint layer (`data-hint`), but four places still used shadcn's `Tooltip`, which opens above its button and knows nothing of the 32 px title bar the app draws on Windows.
- **Fix:** all four moved to `data-hint`, which opens below.
- **Rule:** one kind of tooltip in the app. When a rule names the shared piece, search for the other ones it replaced (`grep -rn "<Tooltip" ui/src`) before calling the rule kept.

### A card of controls in the preview was spaced as a card of facts (FR-007)

- **Area:** ui-blocks, ui-layout
- **Seen:** the owner found the preview's *Print / export size* card tighter than usual: its toggles, size picker, advice and border switch sat 4 px apart, against 12 px in the same card in the panel and in *Date stamp* beside it.
- **Why:** it was an `InspectorSection`, whose tight rows are meant for the photo's facts (capture date, location); the same controls in the panel sit in a `SectionCard`.
- **Fix:** the preview's print size card is a `SectionCard`; STYLE_RULE §4 says which card is for what.
- **Rule:** a card of controls is a `SectionCard` wherever it appears; `InspectorSection` is only for facts. Compare a shared card in both places side by side before calling it done.

### Measure the benchmark too: half the "memory after thumbnails" was the benchmark's own (NFR-004)

- **Area:** measure
- **Seen:** the real trip's export peaked at 2.14 GB; 1.27 GB stayed resident after the thumbnail pass, before the export began.
- **Why:** `measure_folder` made T1 thumbnails on every core, where the app uses two background threads, and kept its own preview measurements (a decoded 20 MP photo, the file, a preview cache) alive through the export. The real cost was elsewhere: the print encoder's optimized Huffman tables keep every coefficient of the image, about 160 MB a 20 MP photo, and take a third of the export's time, for files 0.9 % smaller.
- **Fix:** the benchmark mirrors the app (two T1 threads, its measurements let go, the export's RSS sampled while it runs); prints use the standard tables; photos in flight follow the largest one.
- **Rule:** before optimizing a number, check that the tool measures what the app does, and time each stage of one item; a lossless option still has a cost in memory. Two JPEG encoder paths can differ by a few levels even when only the Huffman setting changes, so compare each against the source, not against each other.

### `glyph_bounds` is the line box, not the glyph: a "cap height" that was always 1 (FR-076)

- **Area:** text-i18n, decode-third-party, print-post
- **Seen:** the test that keeps a bundled postcard face's strokes thick enough failed the same way after scaling the handwriting face by its capital height: the scale was exactly 1.
- **Why:** `postcard::cap_height` measured `font.glyph_bounds(&scaled_glyph('H'))`, which ab_glyph sizes by the face's ascent and descent, the same for every glyph. Every face got 1, so the stamp box's word was sized by its whole line, not by its capitals as its comment said.
- **Fix:** a capital's height now comes from its outline (`outline_glyph(…).px_bounds()`, `postcard::capital`). The old helper went: the stamp word is the same size as before, and its constant now says it is a line height.
- **Rule:** to measure ink, use the outline's `px_bounds`; `glyph_bounds` is only for laying out lines.

### A tooltip placed by a guessed height runs off the window (FR-057)

- **Area:** ui-layout, text-i18n
- **Seen:** the zoom buttons' three-line hint, at the bottom of the preview, was cut off by the window's edge.
- **Why:** `HintLayer` chose above or below with a fixed 40 px allowance, the height of a one-line hint; the new hint was three lines.
- **Rule:** place a floating element after measuring it (`useLayoutEffect`, hidden until placed), never by an assumed size. Check every hint near a window edge with its longest text, in both languages.

### The demo recording exits at once while the dev app runs (screenshots)

- **Area:** resources-tooling
- **Seen:** `FOTOLLECTION_DEMO_FOLDER=… target/debug/fotollection` returned in 0.1 s and wrote no dump.
- **Why:** the single-instance plugin handed the launch to the `tauri dev` app already running, and quit.
- **Rule:** stop the dev app before recording a demo dump (`site/screenshots/build.sh`), then start it again.

### A folded Collapse still takes its stack's gap (UI)

- **Area:** ui-layout
- **Seen:** with *3 mm border* off, its hint sat 12 px under the switch instead of 6; a postcard's cells card had a 24 px gap where its cut-line option was folded.
- **Why:** a folded `Collapse` is 0 px tall but is still a child of a `space-y` stack, so the gaps on both of its sides add up.
- **Rule:** every stack block sets `--stack-gap`, and a folded `Collapse` pulls itself up by it (`collapse.tsx`). Measure with every switch both on and off.

### A style rule without numbers and a check lets the drift back (UI)

- **Area:** ui-blocks, checks
- **Seen:** after one card's spacing was fixed, the same kind of fault was still in other cards: six values for the space inside a field, five label styles, selects of 28 and 32 px side by side, a preview spaced 20 px against the panel's 12 px, and a right panel that looked narrower than the folder list though both were 288 px.
- **Why:** STYLE_RULE said "use the shared pieces" but gave no measures, and nothing failed when a card spaced itself by hand. The right panel's native scroll bar and its extra padding took width the folder list's overlay bar does not.
- **Rule:** the measures are a table in STYLE_RULE §4 (the lego rule), each owned by one block, and `check-lego.mjs` in `npm run lint` fails on hand-made spacing, sizes and toggle groups in `src/features`. Prove a panel change with a measurement table across every mode (`getBoundingClientRect`), every cell the same value.

### A lazy image with no height moves the anchors below it (website)

- **Area:** ui-layout
- **Seen:** the navbar's Coffee button scrolled to a point 800 to 1,800 px above the support section; every other anchor landed right.
- **Why:** the benchmark charts above it were `loading="lazy"` with a width and no height. The page scrolled toward `#support` with each chart counted at zero height; as they loaded on the way, the section moved down and the scroll stopped short.
- **Rule:** every lazy image on the site carries both `width` and `height` (charts get theirs from `site/_data/charts.json`, written by `bench/chart.mjs`). After a layout change, click every in-page link and check where it lands, not only that it scrolls.

### A fit check must count only what prints (FR-073)

- **Area:** print-post, checks
- **Seen:** a postcard address that printed whole on its four lines still showed the red "does not fit" mark.
- **Why:** the text ended with a line break, and `wrap` turned it into one more, empty row, which printed nothing but counted as a fifth line. Rows past the last line were also measured with no room, so each left-over letter became a row of its own.
- **Rule:** drop trailing blank rows before counting, measure rows past the last line as long as it, and test the check on text as the app's field sends it (doubled spaces, a trailing break), not only on tidy strings.

### Faux bold by drawing twice doubles a thin face (FR-073)

- **Area:** text-i18n, print-post
- **Seen:** the owner's postcard showed bold "Minh" with a doubled M, two thin strokes side by side.
- **Why:** bold was the text drawn a second time 0.045 em to the right. Xanh Mono's strokes are thinner than that offset at print size, so the two copies did not touch.
- **Rule:** to embolden, draw at steps of at most half a pixel across the extra width and keep each pixel's highest coverage, then blend once (`text::draw_text_bold`); a test checks one run per stem. Look at a print-size render of a thin face before trusting a style.

### Screenshot steps that pick photos by position (screenshots)

- **Area:** checks
- **Seen:** after sixteen Prague photos joined the demo set, `shoot.mjs` timed out waiting for the crop photo's tile, then for a fifth photo in a folder tab.
- **Why:** the basket and set-aside photos were chosen by their position in the list (`TRIP_QUEUES`), so a new set put the crop photo in *Set aside*, out of the gallery; the folder tabs were matched by name and kept fewer photos than the clicks assumed. The gallery is virtualized too, so a tile far down the list is not in the page until it is scrolled to.
- **Rule:** when the demo set changes, check that every position still names a photo the shot does not show, and reach a photo's tile with `reach()` (it scrolls the grid) instead of assuming it is drawn. Screenshot the page when a wait times out; the cause is on screen.

## 2026-11-03

### Deleting `target/debug/incremental` by hand can leave a debug build that does not link

- **Area:** resources-tooling
- **Seen:** after freeing disk by removing `target/debug/incremental` (8 GB), `npm run dev` failed at link time: `Undefined symbols … drop_glue … rayon_core … fotollection_core.llvm.…`, while `cargo check` and the tests passed.
- **Why:** the core crate's `.rlib` came from a build that used the deleted incremental session; the next build reused it beside freshly compiled crates, and the internal (`.llvm.`) symbols no longer matched.
- **Fix:** `cargo clean -p fotollection-core` and build again (a minute, not a full rebuild).
- **Rule:** free disk with `scripts/clean.sh` (whole profiles), not by deleting part of a profile; if you did, clean the crates that failed to link.

### A setting that regroups the sheets must say so from Rust: the count stayed at 25 after turning postcards on (FR-073)

- **Area:** state-cache, print-post
- **Seen:** the owner turned the new Postcard switch on in the dev app: each sheet showed one photo, but the bar still said 25 sheets for 50 photos, and the grid kept 25 tiles.
- **Why:** the sheet list (`useSheets`) reloads when the filter changes or Rust sends `LibraryChanged`. A setting is not a library edit, so nothing told it that pairing had changed. Listing again from the interface right after the switch would race `set_settings`: the interface shows the new value before Rust has stored it, and the two commands may run in either order.
- **Fix:** `set_settings` emits `LibraryChanged` after storing a settings change that turns postcards on or off, so every sheet list reloads from the new pairing.
- **Rule:** when a setting changes what a list contains, Rust announces it after the change is stored; the interface never guesses from its optimistic copy.

### Sampling at twice the output size still aliases past a 2× reduction: straightened photos got bands (FR-006, FR-072)

- **Area:** image-colour, checks
- **Seen:** a probe for session 6 (stripes 2 px apart, straightened by 0.5° and shrunk) gave flat grey up to 2.5× but bands at 3× and 4× (standard deviations of 44 and 91 levels, against about 1).
- **Why:** `straighten::render` sampled the turned crop at twice the output size, then finished with Lanczos3. At a 3× reduction that is one sample every 1.5 source pixels and at 4× every 2: the bicubic sample sees one pixel, not their average, and a pattern finer than the step folds into a coarse one. The comment said "so fine detail does not alias"; it held only up to 2×.
- **Fix:** sample at the crop's own resolution (one sample per source pixel at most), then Lanczos3 (`fr_072_straightened_reductions_do_not_alias`). The preview samples its 2048 px source as before; only a share export of a straightened photo samples more.
- **Rule:** a resampling claim gets a test with a pattern at the Nyquist limit over the whole range of factors, not one factor.

### png 0.18 fills `source_gamma` only when encoding: a PNG's `gAMA` read as absent (FR-072)

- **Area:** decode-third-party, checks
- **Seen:** the new test `fr_072_png_gamma_is_converted` wrote a PNG with `gAMA` 1.0 (linear light) and expected sRGB 188 for 128; it came back 128, unconverted. `colour::declared_to_srgb` alone gave 188.
- **Why:** after `read_info`, png 0.18's `Info::source_gamma` and `source_chromaticities` stay `None`; the chunks as read are in `gama_chunk` and `chrm_chunk` (`source_*` is what the encoder writes, and the docs only say "prefer `source_gamma`").
- **Fix:** `decode_png` reads `gama_chunk` and `chrm_chunk`; `srgb` still marks a file as sRGB.
- **Rule:** for a decoder's metadata field, write a file with the encoder and read it back in a test before trusting the field's name.

### A lock held across rayon work hangs the pool: zooming into a RAW froze every preview (FR-057, FR-016)

- **Area:** rust-concurrency
- **Seen:** the owner opened an ARW, zoomed (the sharp layer came slowly), pressed → for the next photo: its preview spun for five minutes, and so did every photo opened after closing the preview. `measure_zoom` on its own was fast (preview 0.9 s, first region 0.7 s), but on a two-thread pool with a region asked every 150 ms, as the preview window asks, three DNGs stopped after the first photo with the CPU idle: a deadlock, not slowness. The Mac's ARW path (ImageIO) uses no rayon and hid it; rawler (Windows) and our DNG decoder use rayon inside the develop.
- **Why:** `raw::decode` took the `DEVELOP` mutex (one develop at a time, NFR-004) on the pool thread, then the develop ran `par_iter`. A rayon thread that waits for its parallel work runs other queued jobs of its pool meanwhile; it took up a zoom request, which called `raw::decode` and waited for `DEVELOP`, held below it on the same thread. The other thread waited for the lock too, and no preview, region or source could be answered again. A batch export of RAWs could hang the same way. And the first sharp region developed the RAW a second time, because the preview kept only its 2048 px copy.
- **Fix:** `raw::one_at_a_time` runs the develop and its lock on a plain thread of its own, which never takes up other jobs; the caller only waits (test `develops_asked_while_one_runs_all_finish` hangs on the old code). The preview keeps the full image it developed in the zoom cache (`PreviewCache::keep_full`), so the first region needs no second develop (ARW 712 → 42 ms, OPTIMIZATION §5). A failed preview answers its `IpcError` as JSON and the stage shows it with its `ERR-` code; before, an image that failed to load left the spinner on for good.
- **Rule:** never hold a lock while rayon work runs (STYLE_RULE §2, Errors). Test what runs on a pool on a small pool, with requests arriving while one runs, not one call at a time. And every image the UI waits for has an `onerror`.

## 2026-11-02

### A crate yanked between CI and the release stops the release (v0.9.1)

- **Area:** release-ci
- **Seen:** the push of `chore(release): v0.9.1` failed its `security` check: `cargo deny` found `async-executor 1.14.0` (under zbus, on Linux) yanked. The same lockfile had passed CI an hour earlier. Pushing the fix in `Cargo.lock` started no release, because only a change to `Cargo.toml` does.
- **Why:** a yank lands at any time and `cargo deny` checks against today's index. `scripts/release.sh` runs `cargo update --workspace`, which updates only our own crates.
- **Fix:** `cargo update -p async-executor` (1.14.1), committed, then the `release` workflow started by hand (`gh workflow run release --ref main`). No tag had been made, so nothing was published twice.
- **Rule:** run `cargo deny check advisories` just before `scripts/release.sh`; when a release fails before *publish*, fix on `main` and start the workflow by hand, never bump the version for it.

### A repeating pattern has an origin: DNG counted the CFA and black level from the wrong corner (ADR-0030)

- **Area:** decode-third-party, checks
- **Seen:** reading `rawcore/src/cfa.rs` against the DNG specification, `site` and `level` took the 2×2 phase from the stored image's `(x & 1, y & 1)`. A synthetic DNG with its `ActiveArea` at row 1, column 1 read red as green and each pixel with its neighbour's black level; no sample had shown it, because nearly every camera starts its active area on an even row and column.
- **Why:** DNG starts `CFAPattern` and `BlackLevel` at the active area's top-left corner. The code was written and tested only on areas at (0, 0), where both origins agree.
- **Fix:** `Mosaic::phase` counts from `active[0]`, `active[1]`; `BlackLevelRepeatDim` 1×2 and 2×1 are read as well.
- **Rule:** every pattern, table or offset in a format names its origin; write the test with the origin moved off zero (odd, for a 2×2 pattern), where a wrong origin cannot hide.

### A fixture that cannot fail proves nothing: the 16-bit grey test passed on broken code (ERR-IMG-0002, ADR-0033)

- **Area:** checks, decode-third-party
- **Seen:** the audit read that the 16-bit grey path keeps the wrong byte of each sample (jpeg-decoder gives them in the machine's byte order). The first fixture for it decoded with no error at all on the old code.
- **Why:** the fixture's samples were `luma × 257`, whose high and low bytes are equal, so keeping either byte gives the same picture. A second fixture, with a low byte unrelated to the high one, failed on the old code at once (mean error 79 of 255), and passes with the fix.
- **Also found by writing fixtures first:** a JPEG cut short decoded "fine" as half a photo on grey (now refused, `ERR-IMG-0006`); Adobe CMYK, suspected, decodes right on zune, while the reference decoder's fallback really came out negative (a difference of 255 between the two decoders).
- **Rule:** before trusting a fixture, make it fail on the code it is meant to catch: build it so the wrong answer and the right one differ, and run it once on the old code. Read the dependency's source for byte order and inversions, never the comment above our call.

## 2026-11-01

### Rotate photo turned the whole collage sheet (FR-035)

- **Area:** print-post, state-cache
- **Seen:** on a collage sheet, *Rotate photo* on the first photo stood the sheet up instead of turning only the photo in its half.
- **Why:** the sheet takes its orientation from its first photo's shape, and that shape was read after the photo's turns in its cell, so turning the photo also changed the input that decides the sheet.
- **Fix:** `sheet::layout_turned` lays the sheet out from the photo before its cell turns, in the panel, the crop editor, the preview and the export.
- **Rule:** a setting that changes one thing must not feed the input of another decision; when a value is derived (the sheet's orientation from the first photo), derive it from the state before the new edit, and test that the edit leaves the rest unchanged.

### The APT repository's first real run copied a folder into itself (ADR-0035)

- **Area:** release-ci
- **Seen:** the first website build after v0.8.2 failed in *APT repository*: `cp: cannot copy a directory, '.', into itself, '_site/apt/.'`. Every earlier build had skipped the step, since no release had a `.deb` yet.
- **Why:** `apt-repo.sh` took its output folder as given (`_site/apt`, relative), then `cd` into its temporary folder to build; the relative path then pointed inside that folder.
- **Fix:** the script makes the output path absolute before it changes folder.
- **Rule:** a script that changes folder resolves its path arguments first. A step that only runs once a release exists is run by hand before that release (here, against a test release or a local `.deb`), or its first real run is the test.

### A bare container is not a desktop: the first v0.8.2 run stopped on its own smoke test (ADR-0034)

- **Area:** release-ci
- **Seen:** the arm64 build passed on Ubuntu 22.04, then the AppImage exited with 127 in `debian:12`: `libfontconfig.so.1: cannot open shared object file`. The failed job cancelled the other three, so nothing was released.
- **Why:** an AppImage leaves out on purpose the libraries every desktop already has (fontconfig, freetype, GL, X11: the AppImage exclude list), because bundling them breaks on other drivers. The `debian:12` image has none of them; no one runs a photo app there.
- **Second run:** `ldd` found nothing missing, then WebKit aborted on `libGLESv2.so.2`: it opens GLES with `dlopen` at run time, which `ldd` cannot see. Every desktop has it through Mesa.
- **Fix:** the container first installs GTK 3 and Mesa (`libgtk-3-0 libgl1 libegl1 libgles2 libgbm1 libgl1-mesa-dri`), the floor of any Debian desktop, then runs `ldd` over the extracted AppImage and prints every library still missing before it starts the app. The installers are uploaded before the smoke test and the build matrix no longer stops at the first failure, so a failed run leaves every installer to try locally (Docker on the M3 runs the arm64 one) instead of costing another 30-minute run.
- **Rule:** a test environment must match what a user has, no less: test an AppImage on the desktop floor, not on a bare image. A smoke test that fails prints everything that is wrong at once, and keeps what it tested; a library check by `ldd` misses what is opened at run time, so the app must still start. A release dry run (dispatch before the version bump) catches this without a failed release run.

### Typing in the date stamp made the panel jump and the text slip back (FR-036)

- **Area:** ui-layout, state-cache
- **Seen:** each keystroke in *Line under the date* made the cards below jump up, and the text sometimes went back a few letters before catching up.
- **Why:** two faults. `useSheetInfo` returned `null` whenever `revision` changed, so the note under *Two photos per sheet* vanished until Rust answered and the card shrank. And `CommitInput` commits while typing (every 300 ms); `useRenderSettings` applied every answer, so a late answer to an earlier commit put the older text back into the field.
- **Rule:** keep the last answer while a new one loads (`useLiveQuery`); apply only the answer to the latest request; never feed an outside value into a focused field. STYLE_RULE §4, "Nothing blinks, nothing jumps".

### The dev app failed to link after two builds overlapped (tooling)

- **Area:** resources-tooling
- **Seen:** `npm run dev` rebuilt on a file change while `cargo test` was running, and then every start failed with `Undefined symbols … fotollection_core.llvm…` from the linker; a restart printed `Port 5173 is already in use`.
- **Why:** an interrupted build left `fotollection-core`'s incremental objects half written, so the binary linked against code that was not there. Stopping the Tauri process leaves its Vite server running.
- **Rule:** while the dev app runs, wait for its rebuild before running `cargo test` or clippy, or stop it first. On `Undefined symbols` in our own crate, `cargo clean -p fotollection-core` (it also freed 18 GB) and start again; before a restart, free the port with `lsof -ti :5173 | xargs kill`.

### Collage mode froze the window after one click (FR-048)

- **Area:** state-cache
- **Seen:** with the audit's "Simple and Collage ignore Pro's star and flag filters", the Collage screen drew once, then stopped answering: no click, no key, the screenshot script timed out.
- **Why:** `app.tsx` built the filter for Simple and Collage (`{ ...filter, flag: 'all', minRating: 0 }`) anew on every render, and `useLibrary` refetched whenever the filter *object* changed. Each answer re-rendered the app, which built a new object, which refetched: an endless loop.
- **Fix:** `useLibrary` keys its effect on the filter's content (`JSON.stringify`), as `useSheets` already did.
- **Rule:** a hook that fetches from IPC keys its effect on the request's content (a string), never on an object a caller may rebuild.

### A decoder can be silently wrong: JPEGs came out as green stripes (ADR-0033)

- **Area:** decode-third-party, state-cache, checks
- **Seen:** a v0.8.0 user's folder showed half its photos as green tiles with fine horizontal stripes and a ghost of the picture. The owner first suspected our RAW decoder; the files were JPEGs.
- **Why:** they were saved with one scan per component and colour halved both ways (4:2:0), a rare but valid baseline layout. `zune-jpeg` 0.5.15 reads the Cb scan into the Cr one and returns the result as a success: the brightness survives as the ghost, the colour planes are wrong, hence green. The same decode feeds thumbnails, preview, best shot and export, so prints were green too, and the bad thumbnails stayed in the disk cache keyed only by the file.
- **How we found it:** the symptom (luma kept, chroma wrong, in rows) pointed at the colour planes of a JPEG decode; the upstream tracker had the layout; one fixture per layout, saved with `cjpeg`, reproduced it (mean error 111.9 against 2–4 for the others) before any fix.
- **Fix:** read the layout from the header (`jpeg_layout`); zune decodes only the layouts the corpus proves, `jpeg-decoder` every other one and any file zune refuses; `thumbs::CACHE_VERSION` makes every thumbnail and analysis again.
- **Rule:** a fast decoder is trusted only on the layouts a test proves; everything else goes to a reference decoder. Every decoder upgrade runs the layout corpus first, and an RC never ships. A fix that changes the pixels of files already seen bumps the cache version. When a user reports a picture problem without the file, rebuild the layout from the symptom and make a fixture of it.

## 2026-10-31

### The website build broke on a Liquid include (landing page, FR-048)

- **Area:** release-ci
- **Seen:** the Pages build failed with "Invalid syntax for include tag: name=r alt=t[show_key]" after the "Three modes" section was added; the live site kept the previous build.
- **Why:** Jekyll's `include` parameters take a variable or a quoted string, not a lookup like `t[key]`. The print-basket section next to it assigns the lookup to a variable first, and the new section was written without that step.
- **Fix:** `assign show_alt = t[show_key]`, then `alt=show_alt`, and a named `cycle` so the two sections keep their own alternation.
- **Rule:** never pass `t[...]` straight to `include`; copy the nearest working section's Liquid, and watch the `pages` run after every site push.

### Simple mode came up in English (FR-048)

- **Area:** text-i18n, state-cache
- **Seen:** on a Vietnamese machine, the Simple mode screen and its panel were in English, while Professional was in Vietnamese.
- **Why:** the saved language was applied by `useLanguage`'s effect, and the only component that called it was the language card in Professional's settings panel. Simple mode does not mount that panel, so the language was never applied.
- **Fix:** `App` calls `useLanguage()`, so the language applies in every mode.
- **Rule:** a per-machine preference is applied once, at the top of the app, never as a side effect of the control that changes it.

## 2026-10-30

### A comment in a heading changes its anchor (manual, ADR-0031)

- **Area:** docs
- **Seen:** the docs workflow failed after the manual's chapter anchors went into the guide's titles (`## 1. Choosing the photos to print <!-- choose -->`): links from PRD and STATUS to `USER_GUIDE.md#1-choosing-the-photos-to-print` could no longer be found.
- **Why:** lychee builds a heading's anchor from its raw text, comment included, although GitHub does not show the comment. `check-docs.sh` does not check anchors, so only CI saw it.
- **Rule:** keep markers out of headings: put them on their own line above (`<!-- chapter: choose -->`). After renaming or marking a heading, `grep` the docs for links to its old anchor before pushing.

### A narrow column left on its own looks broken (manual)

- **Area:** ui-layout
- **Seen:** the owner found the manual "pushed to one side": its text had `max-width: 880px` inside the 1180 px `.wrap`, left-aligned, so a wide empty band ran down the right.
- **Why:** reading width was chosen for the text alone, without comparing the page with the landing page, whose sections fill the `.wrap`.
- **Rule:** on the website, content spans the `.wrap` like the landing page's sections ([STYLE_RULE.md §4](STYLE_RULE.md#website-site)); measure that the left and right margins match before pushing.

### A screenshot of the start-up screen (website screenshots)

- **Area:** checks
- **Seen:** the manual's frame-card shot came out as the logo and a loading bar, and a full shoot took almost 8 minutes instead of under 2.
- **Why:** the mock IPC bridge in `shoot.mjs` did not answer `startup_finished`, so the start-up screen (FR-060) stayed until its 15-second safety timer; shots taken right after loading caught it. `scrollIntoView` was not the cause, though it also scrolls the page, not only the panel.
- **Rule:** when the app gains a command it calls at start-up, answer it in the mock bridge; `open()` now waits until `#splash` is gone, and a shot that needs a scrolled panel scrolls that panel's own box.

## 2026-10-27

### Our own DNG was 1 ΔE off the camera's JPEG because of the lens, not the colour (ADR-0030)

- **Area:** image-colour, measure
- **Seen:** with the DNG colour model, one tone curve and a fitted 3×3 matrix, rawcore stayed at ΔE 3.8 from the embedded JPEG, and more matrix or curve freedom did not help.
- **Why:** an error map by region showed it: the centre about 4 L\* too bright, the corners 1.5 too dark. The camera corrects its lens's vignetting in the JPEG; the raw data does not. A global curve cannot fix an error that depends on the position.
- **Fix:** a radial gain `exp(a·r² + b·r⁴)` fitted from the JPEG, alternating with the curve fit; ΔE 2.67, every region within ±0.5 L\*.
- **Rule:** when a global fit stops improving, map the error by region before adding parameters.

### TESTING.md described fuzz targets that had never been made

- **Area:** docs, checks
- **Seen:** the RAW quality gate asked for fuzzing, and TESTING.md listed four targets under `crates/core/fuzz/`. The folder does not exist, and the machine has no nightly toolchain or cargo-fuzz.
- **Why:** the testing plan was written before the code, as if it were already done, and nothing checked it.
- **Fix:** mutation testing on stable Rust (`crates/rawcore/examples/mutate.rs`); TESTING.md now says which fuzzing exists and which is planned.
- **Rule:** docs say "planned" for what is not built yet; check that a path a doc names exists before relying on it.

## 2026-10-26

### "Supported" was written after testing on one system only (FR-016)

- **Area:** release-ci, docs, spec-request
- **Seen:** the website, the README's feature list and the v0.7.0 notes said camera RAW opens as it is, with nothing to install. On Windows it needs Microsoft's Raw Image Extension, and without it RAW files are skipped. The owner found it, not a test.
- **Why:** RAW was measured and checked on macOS, where ImageIO decodes it; the Windows path (WIC) was only described in one row of the README's requirements, while the claims were written as if they held everywhere. And the decision to decode RAW only through the OS (ADR-0023) was taken to keep the relicensing option, without asking the owner whether that was worth an extra install for every Windows user.
- **Fix:** the claims now say what Windows needs; a built-in RAW reader is planned (rawler now, our own decoder next).
- **Rules:** never write "supports" or "works" for a feature before it has been tried on every system the app ships for; and a constraint that costs users a feature (a licence rule, a platform limit) is the owner's decision, so ask before choosing it.

### `URL.pathname` is not a file path on Windows

- **Area:** release-ci
- **Seen:** `npm run lint` failed on Windows because `check-i18n.mjs` opened `C:\C:\Users\…\en.json`.
- **Why:** `new URL('../src', import.meta.url).pathname` gives `/C:/Users/…` on Windows, and `path.join` then repeats the drive letter. CI runs on macOS and Linux, so it never showed there.
- **Fix:** `fileURLToPath(new URL(…))`.
- **Rule:** in Node scripts, turn a `file:` URL into a path with `fileURLToPath`, never `.pathname`.

### WPD hands over a maker's event code in the high half of the GUID (FR-063)

- **Area:** decode-third-party
- **Seen:** the a6400 driven through WPD sent no events we recognised. A temporary log of each event's GUID showed `C2030000-5738-4FF2-8445-BE3126691059`, where the code was expected in the low 16 bits.
- **Why:** WPD builds a maker's event GUID from `WPD_EVENT_MTP_VENDOR_EXTENDED_EVENTS` and puts the PTP event code in the high 16 bits of its first field.
- **Fix:** `vendor_event_code` reads `data1 >> 16`; a test uses the GUID as seen.
- **Rule:** when a platform API rewraps camera data, log what it really hands over before trusting the documented shape.

### A Sony shot needs time between the shutter steps (FR-063)

- **Area:** decode-third-party
- **Seen:** the four shutter steps, sent back to back (about 40 ms), answered `OK` but the a6400 did not shoot. No event came, and the shot state stayed 0.
- **Why:** the half press starts autofocus, and releasing within milliseconds cancels it. Remote's own fast presses also failed twice in the second recording.
- **Fix:** `SHUTTER_STEP_GAP` = 300 ms between steps; it shot 4 of 4. A missing `0xD215 = 0x8001` within a few seconds means "did not shoot".
- **Rule:** an `OK` to a control operation means "received", not "done". Check the camera's state afterwards.

### dumpcap does not see USBPcap (FR-063)

- **Area:** resources-tooling
- **Seen:** on Windows with Wireshark, USBPcap and Npcap installed and the USBPcap driver running, `dumpcap -D` listed only network cards, so `scripts/camera-capture.ps1` said "No USBPcap interface found"; `tshark -D` listed `\\.\USBPcap1` and `\\.\USBPcap2`.
- **Why:** USBPcap reaches Wireshark as an extcap interface, and only `tshark` and Wireshark start extcap programs; `dumpcap` alone never lists or opens them.
- **Fix:** the script lists and records with `tshark`. When USBPcap is installed separately (winget), `USBPcapCMD.exe` must be copied into Wireshark's `extcap` folder, and a silent Wireshark install leaves out Npcap ([cameras/capture-guide.md §5](cameras/capture-guide.md#5-if-something-goes-wrong)).
- **Rule:** record USB on Windows through `tshark`, never through `dumpcap` directly.

### A camera says nothing while its card is being listed (FR-063)

- **Area:** decode-third-party
- **Seen:** the GX9 opened a session, then did not answer `GetDeviceInfo` within 10 s; the a6400, with few photos, answered at once.
- **Why:** right after a session opens, ImageCaptureCore lists every file on the card (70 here) over the same USB pipe, and the body handles one transaction at a time, so our command waited behind the listing.
- **Fix:** `probe_camera --settle` waits before the first command; the real driver waits for `deviceDidBecomeReadyWithCompleteContentCatalog` before it sends anything, and keeps generous timeouts.
- **Rule:** with ImageCaptureCore, send nothing to a camera until its catalog is complete; a timeout right after opening is not proof that the camera cannot do the operation.

## 2026-10-25

### Installer settings fail only when installers are built (FR-054)

- **Area:** release-ci
- **Seen:** the v0.7.0 release failed on Windows; v0.7.0-beta.1 had passed, because a pre-release builds no MSI.
- **Why:** the WiX fragment for "Open with" referenced the executable as `[#Path]`, a file in another feature of Tauri's template, which the MSI validator rejects (ICE69). `ci` compiles and tests but never bundles, so nothing ran this file before the release.
- **Fix:** the registry values name the executable by path (`[INSTALLDIR]fotollection.exe`); a new `installers` workflow builds the MSI and the NSIS installer whenever their settings change, and the release was started again by hand.
- **Rule:** anything that only the bundler reads (`src-tauri/windows/`, `tauri.conf.json`) is proved by the `installers` workflow before a release, not by the release.

### macOS hands over a file before the app exists (FR-054)

- **Area:** release-ci
- **Seen:** opening a photo with Fotollection while it was closed started nothing: no window, no crash report. Run from the terminal, the bundle worked.
- **Why:** on a cold launch from Finder, macOS sends `RunEvent::Opened` before `setup` has called `manage(AppState)`. Routing the file called `app.state()`, which panics before `manage`, and the release build (`panic = "abort"`) died silently. Double-clicking a closed project hit the same path ever since FR-023. A second gap: the project request was announced only by `MenuAction`, which can fire before the page listens.
- **Found by:** `open --stdout … --stderr … -a Fotollection.app photo`, which shows the panic that the GUI launch hides.
- **Fix:** `open_with::route` queues paths while `try_state::<AppState>()` is `None` and setup routes them once start-up is over; the UI asks `document_requested` / `take_photo_request` after `StartupFinished` instead of relying only on events.
- **Rule:** an OS event handler never assumes the app state exists (`try_state`), and every OS hand-over is kept in Rust until the UI takes it. Test cold launches through `open -a`, not only with the app running.

### EXIF's Make is a company, not a brand (FR-040)

- **Area:** decode-third-party, text-i18n
- **Seen:** the info frame said "Shot on NIKON CORPORATION NIKON D750" for the Nikon RAW sample.
- **Why:** the camera label dropped the make only when the model started with the whole make; Nikon, Ricoh and Olympus write the company ("NIKON CORPORATION", "RICOH IMAGING COMPANY, LTD.") in Make and the brand in Model.
- **Fix:** trailing company words are dropped from the make, and the model is compared word by word, ignoring case (`Library::camera_label`).
- **Rule:** text built from EXIF is checked on files from several makers, not only the owner's own camera; the CC0 RAW samples cover nine.

### A RAW can look like a plain TIFF (FR-016)

- **Area:** decode-third-party, measure
- **Seen:** measured before writing the feature, ImageIO returned a NEF as 160 × 120 and could not open an ARW at all, while `sips` handled both.
- **Why:** NEF, ARW, CR2 and DNG start with an ordinary TIFF header. From bytes alone ImageIO read the NEF as a TIFF (its first image is a thumbnail); `sips` passes the file name, so it knew.
- **Fix:** pass the format's type identifier as a hint, take the largest image in the file; on Windows ask WIC for the RAW decoder directly.
- **Rule:** measure every format on a real sample before building on it; a format family can hide a case that breaks the design.

### Some characters turn into emoji on iOS (website)

- **Area:** text-i18n, ui-blocks
- **Seen:** the footnotes' back link `↩` and the `☕` in the support heading showed as colour emoji on an iPhone.
- **Why:** characters with an emoji presentation are drawn as emoji by iOS unless a text selector follows them.
- **Fix:** Lucide icons (`corner-left-up`, `coffee`) as inline SVG, like every other icon on the site.
- **Rule:** no pictographic characters in the UI or on the site; use Lucide (STYLE_RULE: Lucide icons only).

### A red check hid for three pushes (CI)

- **Area:** checks, release-ci, docs
- **Seen:** the owner noticed red crosses on the last commits on GitHub; the `docs` workflow had failed since the v0.6.0 plan change, while only `pages` and `release` were being watched.
- **Why:** moving the releases added an item to the "Next, in order" list in STATUS.md without renumbering the last one (`7.` twice); markdownlint's MD029 rule fails on that. `check-docs.sh` does not run markdownlint, and the markdownlint line of DOCS_GUIDE §3 was skipped.
- **Fix:** renumbered; each workflow now runs only when its own files change (RELEASE.md §4), so every red cross means something.
- **Rule:** run every line of DOCS_GUIDE §3 before pushing docs.
- **It happened again** the same evening (`` `crx ` `` in ADR-0023 slipped through a `npx … | tail -1 && git commit` chain), so the fix became structural: `scripts/check-docs.sh` now runs markdownlint itself, with CI's version and rules, and its exit code is the only thing to check. After pushing, look at every run that started (`gh run list --limit 5`), not only the one expected.

### A CSS `scale()` throws image pixels away (FR-057)

- **Area:** image-colour
- **Seen:** zoomed to 800 %, the full-resolution layer arrived (Rust log: 1,222 px wide, 45–137 ms) and sat in the right place, yet looked as soft as the 1600 px preview under it.
- **Why:** the layer was laid out at its small fit size (125 CSS px) and enlarged with `transform: scale(8)`. WebKit rasterises an element at its layout size first, then scales that bitmap, so the extra pixels never reach the screen.
- **Fix:** size the layer at its final on-screen size and only `translate` it (`use-sharp-region.ts`, `layerStyle`).
- **Rule:** to show detail, an image's layout box must have as many CSS pixels as it should display. CSS `scale()` is fine for motion, never for sharpness.

### Jekyll `include` parameters cannot be expressions (website)

- **Area:** release-ci
- **Seen:** the live site still lacked the print-basket section; the GitHub Pages workflow had failed on every push since that commit, unnoticed.
- **Why:** `{% include shot.html alt=t[show_key] %}`: an `include` parameter must be a plain variable or a string. Liquid stops the whole build.
- **Fix:** `{% assign show_alt = t[show_key] %}` first, then `alt=show_alt`.
- **Rule:** after a website change, build it locally with the Pages image ([site/README.md](../site/README.md) "Preview locally") and check that the `pages.yml` run is green after the push.

### `command | tail` hides the exit code

- **Area:** checks
- **Seen:** `scripts/check-docs.sh 2>&1 | tail -1 && git commit …` committed although the check had found two problems.
- **Why:** a pipeline returns the exit code of its last command, here `tail`, which succeeds.
- **Rule:** never chain on a piped check. Run the check on its own, or test its output (`grep -q "all checks passed"`), or use `set -o pipefail`.
- **It happened again** (2026-11-08): `npm test --silent 2>&1 | tail -3` sat in a commit chain, and `ui` has no `test` script; `tail` hid the error. The UI's tests are `npm run lint` and `scripts/ui-check.sh`. Never pipe a gate inside a chain, and run a gate once on its own before chaining it, so a missing script shows.

### Editing code while a build runs produces a mixed build

- **Area:** resources-tooling
- **Seen:** `tauri build` failed with "no `Region` in `preview`" although the code was complete.
- **Why:** Cargo had already compiled `fotollection-core` from the old `preview.rs` when the new code reached `src-tauri`.
- **Rule:** finish the edits, then build. While a long build runs, only edit files it does not compile (docs, the website).

### A hot reload that adds a hook to an open component blanks the app

- **Area:** resources-tooling
- **Seen:** the dev app turned white after a temporary `useEffect` was added to the zoom hook while the preview was open.
- **Why:** React Fast Refresh keeps the mounted component's hook list; a different number of hooks is a hook-order error, and with no error boundary the tree unmounts.
- **Rule:** this is a dev-only artefact, not a bug: restart `npm run dev`. Prefer changes that keep the hook count when testing live.

### GPL-3.0 cannot forbid sharing or selling (website)

- **Area:** docs
- **Seen:** the owner asked for "no redistribution or resale in any form" on the site.
- **Why:** GPL-3.0 grants both and §7/§10 void any added restriction; such a line would mislead.
- **Fix:** the footnotes protect what can be protected: the official name, logo and downloads, a request to tell the author, a request to credit fotollection.org. Real options are relicensing future versions ([ADR-0008](adr/0008-license-gpl3-with-relicensing-option.md)) or a registered trademark.
- **Rule:** never publish a licence term the licence itself does not allow; say what actually protects the author.

## Before 2026-10-25

### Rounding a zoom region can step outside the photo (FR-057)

- **Area:** checks
- **Why:** rounding fractions to 4 places can make `x + w` slightly more than 1, which Rust rightly refuses.
- **Rule:** round region starts and sizes **down** in the UI; Rust still validates every value ([SECURITY.md](SECURITY.md) §2).

### Mock data falls behind the real bridge (screenshots)

- **Area:** checks
- **Seen:** website screenshots showed `NaN` counts and settings that did not stick.
- **Why:** the mock IPC bridge in `site/screenshots/` lacked fields added to `PhotoList` and did not store `set_settings`.
- **Rule:** when a command or a type gains a field, update the mock bridge in the same commit, and read the shots before publishing them.

### Ask before building a layout the user described in words (FR-040)

- **Area:** spec-request
- **Seen:** *Fit* was built twice the wrong way before the owner explained it with real sizes.
- **Rule:** for a visual rule, restate it with numbers (10 × 15 cm keeps 10 × 15; *Fit* adds 5 mm on three sides plus the bar) and get a yes before coding.

### A pressed button shaded from its resting colour read flat (FR-141)

- **Area:** ui-blocks
- **Seen:** RollSense's button, pressed, still looked raised after a first fix that darkened its face and its hollow (owner, 2026-11-18, a screenshot).
- **Why:** `pressed-in` shades from `--face`, which still held the resting violet (L 0.5) while the face shown was darker (L 0.39): the hollow came out at the face's own lightness and the inner ring lighter than the face, so no depth showed.
- **Rule:** a control that changes its background when pressed sets `--face` to that same colour, so the depth is shaded from what is shown; check the hollow is darker than the face by numbers, not by eye.

### Picking every member of a duplicate group deleted the original too (FR-141)

- **Area:** state-cache
- **Seen:** the release review (2026-11-18) found that ticking *Duplicates* and pressing *Delete* sent every copy to the Trash, the original included; on a NAS without a Trash, the second confirm deleted them for good.
- **Why:** `set_duplicates` took every member of each proven group: a group is a relation, but a delete needs a keeper.
- **Rule:** a facet that feeds a delete names what stays, not only what matches: one keeper per group, tested (`fr_141_duplicates_keep_one_copy_of_each_group`); and the permanent path is guarded in Rust, never by the interface alone.

### A view's filter must reach every action on that view (FR-141)

- **Area:** state-cache
- **Seen:** opened from RollSense, the preview stepped through the pick with ←/→ while its export and colour took the whole folder (UX review, 2026-11-18).
- **Why:** the grid got `viewFilter` and the preview and export panel got `filter`: two scopes for one screen.
- **Rule:** one filter value per mode (`proFilter`) is passed to the grid, the preview and every panel that acts on "the photos shown"; a count shown and a scope acted on come from the same value.

### Features shipped in a day skipped the style audit, and the depth broke (UI)

- **Area:** ui-blocks
- **Seen:** after a day of RollSense features the owner sent two screenshots (2026-11-18): the select bar's basket a flat tan slab beside lipped cells, and the pressed Select button reading as raised; an audit then found 10 more slips (the pick chip carrying the column's violet lips into the toolbar, a mark-to-delete red in one place and neutral in another, a split toggle with no pressed look, notes with the wrong action size).
- **Why:** each feature passed `tsc`, lint and ui-check, but no check knew these rules: a solid button inside a `ButtonGroup`, `aria-pressed` on an outline button, `theme-sense` outside its column, a note's action size; and the pressed face kept the plain accent, which in dark reads as an edge, not a hollow.
- **Rule:** a UI feature is not done before the `style-audit` skill ran on it, even when features ship fast; every slip it finds that code can catch becomes a `check-lego` rule in the same commit (seven added that day), and the pressed look is one recipe, `bg-pressed`, for every control.
