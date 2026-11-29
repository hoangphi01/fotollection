# User Guide — Fotollection

> **Status:** Living · **Last reviewed:** 2026-11-12
>
> How to use the app, step by step, for the person at the keyboard. It describes behaviour that has shipped or is on `main`; the reasons and the full rules are in [PRD.md](PRD.md), linked from each section. Update it in the same commit as any change a user would notice ([DOCS_GUIDE.md](DOCS_GUIDE.md)).
>
> **This is also the manual on the website** ([fotollection.org/manual](https://fotollection.org/manual/), [ADR-0031](adr/0031-manual-on-the-website-from-the-user-guide.md)). Keep [USER_GUIDE.vi.md](USER_GUIDE.vi.md) in step: the same chapters, anchors (`<!-- chapter: id -->` on the line before a chapter title, after a blank line) and screenshots (`<!-- shot: name | alt text -->`), with the app's own labels. Shoot changed screenshots again with `site/screenshots/build.sh`.

<!-- chapter: start -->

## 1. Getting started

Fotollection works on the folders of photos you already have. It reads them where they are, and never moves, renames or changes a file ([FR-001](PRD.md#fr-001--import-photos)).

**The welcome** ([FR-109](PRD.md#fr-109--a-welcome-screen-on-the-first-launch)): the first time Fotollection opens after it is installed or updated, it starts in your computer's language and opens on **Language**: a greeting in every language over a photo of the chosen language's country, and the list of languages with their flags, one click to switch ([FR-124](PRD.md#fr-124--pick-the-language-on-the-welcomes-first-page)), and **Home time**: *This computer*, or *Another place* found by its country or city; a camera that writes no time zone is read in it, and it stays when you travel with the computer ([FR-145](PRD.md#fr-145--one-time-base-utc-instants-the-places-local-time-a-home-zone)). Five short pages then show the basics, each over a picture of the app: opening photos, the three modes, choosing the best, making them yours and printing. **Next** and **Back** move between them, the list on the left jumps to one, and the last page has **Show at every start** and **Start**, the only way out, so it is read through once. Settings → General → *Show the welcome again* brings it back. After an update, if the new version's welcome asks for a setting you have not chosen (the home time, from v0.14.4), only that setting's page opens, *New settings* with **Done**, not the whole welcome ([FR-146](PRD.md#fr-146--after-an-update-the-welcome-shows-only-the-new-settings)).

**This manual, in the app** ([FR-110](PRD.md#fr-110--the-manual-inside-the-app-offline)): Settings → **Manual**, or *Help → Fotollection Manual* on a Mac, shows this whole guide inside the Settings window, with its pictures, in the app's language, also with no internet. The list at the top picks a chapter and searches their words; **Back** and **Next** at the foot turn the chapters.

1. **Open a folder:** click **Open folder** (the folder icon next to *Library* in the sidebar), or drop a folder anywhere on the window. Its subfolders come too. JPEG, PNG, HEIC and camera RAW are read (chapter 14).
2. **The sidebar** lists, under *Library*:
   - **Workspace**: every photo from every folder still in play, all but those set aside (chapter 4); after *Keep best* it holds the best shot of each group, from every folder together, ready to edit and print;
   - **Print basket** and **Set aside**: the two holding areas (chapter 4);
   - **each folder**, with its count. Click a folder to show only its photos. Ctrl/⌘-click, or the **Select folders** button, shows several together. The **×** that appears on a folder removes it from the library; the files stay on disk.
3. **Refresh folders** (the circling arrows) picks up photos added to these folders since; your edits are kept.
4. **The gallery** fills the middle. The toolbar above it holds *Photos* / *Groups* and *Find best shots* (chapter 3), the photo count, *Select* (chapter 4) and the filters (chapter 2).
5. **The Print settings panel** on the right holds, top to bottom: *Print / export size* (chapter 5), *Date stamp* (chapter 8), *Info frame* (chapter 9), *Camera clocks* (chapter 11) and *Places* (chapter 10) once the library has them, then the export controls (chapter 12) and the version number (chapter 17).

<!-- shot: grid | The library, culled with stars and picks -->

**Three modes:** the buttons at the top of the sidebar switch between **Simple** (one photo at a time, ↑ keep, ↓ drop, then export: chapter 18), **Collage** (two photos on one print: chapter 19, or postcards: chapter 20) and **Pro**, the app this guide describes. Your photos, basket and settings are the same in every mode, and the mode is remembered on this computer. **Cmd/Ctrl+1**, **2** and **3** switch between them, also from a preview, which closes (not while a crop is being edited) ([FR-048](PRD.md#fr-048--simple-collage-and-professional-modes)).

**Language and look:** open **Settings** (the gear beside *by @hoangphi01* at the top of the sidebar, or **⌘,** / **Ctrl+,**), then choose *English*, *Deutsch*, *Magyar*, *Tiếng Việt*, *한국어* or *日本語* under **Language** in *General* (chapter 23; Deutsch and Magyar from v0.14.1, [FR-123](PRD.md#fr-123--hungarian-interface), [FR-127](PRD.md#fr-127--german-interface), 日本語 and 한국어 from v0.14.2, [FR-128](PRD.md#fr-128--japanese-and-korean-interface)); it is the same in every mode. The three buttons at the foot of the sidebar set the look: **Follow the system**, **Light** or **Dark** ([FR-020](PRD.md#fr-020--localization), [FR-052](PRD.md#fr-052--appearance-theme-title-bar-and-hints)). **Motion** in *General* keeps the interface still: *Follow the system* moves as the system's *Reduce motion* says, *Reduce* turns slides and zooms into short fades ([FR-100](PRD.md#fr-100--motion-that-feels-like-one-app)).

<!-- chapter: cull -->

## 2. Stars, flags and filters

Mark photos as you look through them, then show only the ones you want ([FR-022](PRD.md#fr-022--culling-rate-flag-filter)). Stars and flags never change the photo file; they are saved in the project.

1. Select a photo in the gallery, or open it in the preview.
2. Press **1**–**5** to give it stars, **0** to clear them.
3. Press **P** to pick it, **X** to reject it, **U** to clear its flag. A rejected photo stays in the gallery, faded, until you filter it out; nothing is deleted.
4. In the preview, the **Rating & flag** card does the same with the mouse: click a star (click it again to clear), **Pick (P)** or **Reject (X)**.
5. Filter the gallery with **Filters** at the right of the toolbar. It opens three choices:
   - flags: **All**, **Picks**, **Unflagged**, **Rejects** or **Unusual files**;
   - stars: **Any rating**, or **≥ 1** to **≥ 5**;
   - file kind: **All files**, **RAW only** or **Non-RAW**. RAW photos carry a **RAW** badge in the theme colour in the gallery.

   While a filter is on, the button is outlined in the theme colour and says how many are on ("2 filters"), and the count shows how many photos are shown out of how many. **Clear filters** in the same place, or **Show all photos** when nothing matches, brings everything back.

   **Unusual files** ([FR-071](PRD.md#fr-071--image-facts)) are the ones outside the common path, marked with an **ⓘ** in the gallery: a CMYK or 16-bit JPEG, an Adobe RGB photo, a Fujifilm X-Trans RAW, a DNG kind the app does not develop itself yet. The preview's **This photo** card says what each file is, under its size: for example *JPEG · 4:2:0 · Baseline · 8-bit · Display P3 · read by zune-jpeg* or *ARW · Bayer RGGB · 14-bit · read by ImageIO*. A camera RAW other than DNG shows its sensor once it has been opened in the preview. Give this line in a bug report.

<!-- shot: manual-filters | Filters open above the gallery: flags, stars and file kind -->

What the filters show is also what *Export* writes (chapter 12). Stars and rejects from Lightroom and other apps come in by themselves (§10.1).

**Right-click a photo** in the gallery, the preview or the filmstrip (or press **Shift+F10** or the menu key) for its actions, as in Lightroom ([FR-148](PRD.md#fr-148--the-desktop-conventions-a-user-expects)): **Open in preview**; **Rating ▸** and **Flag ▸**; **Print basket**, **Set aside**, **Rotate left / right**; **Copy settings…**, **Paste settings**, **Date and place…**; **Export…** and **Show in Finder** (**Show in Explorer** on Windows); **Mark to delete**, and the red **Reset settings** last. Each row shows its key. On a ticked photo the menu acts on every ticked photo (*Export 12 photos…*); on any other photo it acts on that one alone and your ticks stay.

**Right-click a folder** in the library list for **Show in Finder** (**Show in Explorer**), **Refresh folders**, **Sort with RollSense** (Pro mode), **Export this folder…** (all its photos, whatever the filters) and the red **Remove … from the library**, which keeps the files on the disk.

<!-- chapter: best-shot -->

## 3. Best shot

Bursts and near-identical shots are grouped, and the best of each is suggested with its reasons ([FR-041](PRD.md#fr-041--best-shot-suggestions)). Nothing is rejected until you choose, and nothing is ever deleted.

1. Click **Find best shots** in the toolbar. The view switches to **Groups** while the photos are analysed on this computer; **Stop** ends it early. Photos already analysed are not looked at again.
2. Each group shows its shots in a row. The suggested one is marked **Best**, and the group says **Best of n** with its reasons: *n % sharper*, *Less camera shake*, *Eyes open*, *Better exposure*, *Fewer clipped highlights*, *Less noise*. When the shots score almost the same, it says **Near tie**.
3. **Compare** shows the group's shots large, side by side, with a bar for each measure (*Sharpness*, *Eyes*, *Steadiness*, *Exposure*, *Highlights*, *Noise*) and how many faces have their eyes closed. **Keep this one** keeps the shot you prefer, and sets the others aside the same way.
4. **Keep best** keeps the suggested shot: it is picked, and the others in the group are rejected and set aside, so the Workspace keeps only the shots worth working on, from every folder; *Set aside* holds the others, ready to come back. In a group that is too close to call, it opens *Compare* so you choose. **Keep best in n clear groups**, above the groups, does it for every group that is not too close to call.
5. Back in **Photos**, show only the **Picks** (chapter 2). **Cmd/Ctrl+Z** takes any of this back.

<!-- shot: manual-groups | A group of four shots of a cat: the sharpest is suggested as the best, 63 % sharper -->

<!-- shot: groups | Compare: the four shots of the cat side by side, with a bar per measure -->

<!-- chapter: choose -->

## 4. Choosing the photos to print

A trip gives hundreds of photos; only a handful go to the lab. Fotollection keeps that choice in two **holding areas**, next to the gallery ([FR-050](PRD.md#fr-050--print-basket)):

| Area | What it holds | Where it is |
|------|---------------|-------------|
| **Print basket** | The photos you will print | Sidebar, under *Workspace*, with its count |
| **Set aside** | Photos you put away for now. They leave the gallery but are **never deleted or moved on disk** | Sidebar, under *Print basket*, with its count |

A photo is in the gallery, in the print basket, or set aside, never in two at once. Photos in the basket stay visible in the gallery, with a small basket badge in the top-right corner of their thumbnail; photos set aside do not appear in *Workspace* or in the folders until you bring them back. Stars and pick/reject flags are separate: a pick does not have to be printed, and the basket is not a flag.

Both areas are saved in the project (`.fotollection`) and in the session, so they are still there after you quit and reopen the app. Every move can be undone with **Cmd/Ctrl+Z**.

### 4.1 Workflow A: decide photo by photo in the preview

1. Open a photo: double-click it, or select it and press **Enter** (or **Space**).
2. Look at it with the print settings applied.
3. Press **↑** to put it in the **print basket**: the next photo opens straight away.
4. Press **↓** to **set it aside**: it leaves the gallery, and the next photo takes its place.
5. Press **→** to move on without deciding, **←** to go back.
6. Repeat until the end of the trip. **Esc** closes the preview.

<!-- shot: swipe | A photo in the print basket, with the keys to keep going -->

**The panel on the right has four tabs** at its head, as Lightroom's tools: **Edit** (**E**: what the photo is, RAW colour, Basic, Tools), **Crop** (**R**: the crop editor), **Print and export** (print size, date stamp, info frame, export) and **Info** (**I**: stars, date, place). One tab is shown at a time, so the panel stays short.

**The row above the photo** holds its tools, so nothing covers the photo ([FR-095](PRD.md#fr-095--a-develop-view-a-lightroom-user-can-read)): undo and redo first, then copy, paste and reset settings, the turn buttons (an arrow on a square, so they are never taken for undo), *Print basket*, *Before*, *Export*, then the zoom, the filmstrip button, the window button and **ⓘ** (*Crop* is now a tab of the panel), which lists every key. Each button's hint names its key. If you come from Lightroom, its keys work here: **R** crops, **\\** shows the photo before its colour and back, **Z** goes between fit and 1:1, **⌘[ ⌘]** rotate, **⇧⌘E** exports.

The **Print basket** button does the same as ↑, and shows *In the basket* when the photo is already in it; click it again to take the photo out. A photo that was set aside shows **Back to the gallery** instead.

**The filmstrip** under the photo shows the photos of the view, in the gallery's order, under a line that says where you are and the photo's name (*25 / 422 · P1067823.JPG*), as Lightroom's does; with their stars, basket and RAW marks ([FR-090](PRD.md#fr-090--a-filmstrip-in-the-photos-preview)): click one to open it, however far it is. The filmstrip button in the row above the photo hides it, keeping only that line, and shows it again; the app remembers your choice.

**Fill the app window:** press **F**, or the window button in the row above the photo, to let the preview fill the whole window instead of a dialog; press it again to come back. The app remembers it, and Settings → General → *Photo preview* sets it too. Filled, a column on the left adds what Lightroom has there ([FR-095](PRD.md#fr-095--a-develop-view-a-lightroom-user-can-read)):

- **Histogram** ([FR-098](PRD.md#fr-098--reading-the-photo-histogram-clipping-white-balance)): how the photo's red, green and blue (blended where they meet) and its light (the line) spread from black on the left to white on the right, as it looks now with its colour, never counting the date stamp or frame. It follows a slider as you drag it. A line under it says how much is blown (pure white) and blocked (pure black) when any is; the ⚠ button on its title, or **J**, marks them on the photo, blown in red and blocked in blue, and the marks follow your sliders. The pipette beside it, or **W**, picks the white balance: click something in the photo that should be neutral grey (a wall, a road, a white shirt in the shade) and warmth and tint follow, as one step; **Esc** cancels. In the window layout (**F**) it tops the left column, also when a narrow window keeps that column folded: the button at the start of the row above the photo, or **Tab** from the photo, shows it, and the photo then fits between the two columns; the button on the column's head, *Overview*, folds it again, and the row above the photo scrolls sideways if its buttons no longer fit; a line at the head of the right panel says so; in the smaller window, which has no left column, it heads the panel on every tab, and in Collage mode it heads the picked photo's cards, with **J** and **W** there too (chapter 19).
- **Navigator:** the photo small, with the part on screen outlined while zoomed; click or drag in it to look elsewhere. The buttons in its title, *Fit*, *Fill*, *1:1* and *2:1*, zoom at once.
- **History:** this photo's changes, newest first, each named (*Warm / cool +8*, *Crop*, *Date stamp*). Click one to bring the photo back to how it was then; that is a change too, so **Cmd/Ctrl+Z** undoes it. Stars, flags and the basket are not part of it and never change when you go back.

**Tab**, pressed after clicking the photo, hides the side panels for a bigger photo, and brings them back. In a window narrower than 1400 px the left column starts hidden, so the photo keeps its room; **Tab** then shows it over the photo.

When you open the preview from the *Print basket* or *Set aside* view, ↑ and ↓ move the photo to the other area; a photo that stays where it is moves on to the next one.

**The photo at a glance:** the first card on the right, **This photo**, says what you are looking at ([FR-078](PRD.md#fr-078--the-photo-at-a-glance-in-the-preview)): the camera and lens (with the names you gave them for the info frame, chapter 9), the exposure as the frame prints it (*20mm · F1.7 · 1/60s · ISO800*), where and when it was taken, its size in pixels, megapixels and megabytes, and what the file is (chapter 2). Click its title to fold it away, and again to open it; it stays as you left it for the next photos. The cards further down change the date and the place.

<!-- shot: manual-summary | The This photo card at the top of the preview: camera and lens, exposure, place and date, size -->

### 4.2 Workflow B: tick photos in the gallery (select mode)

1. Click **Select** in the toolbar, above the photos. It becomes **Done**, and a bar appears under the toolbar.
2. Click photos to tick them: a tick circle appears in the bottom-right corner, and the photo is outlined in the theme colour. Click again to untick.
   - **Shift+click** ticks every photo between the last one ticked and this one.
   - **Cmd/Ctrl+A** or **Select all** ticks every photo shown.
   - **Enter** ticks or unticks the selected photo.
3. In the bar, choose what to do with the ticked photos:
   - **Print basket**: put them in the basket.
   - **Set aside**: take them out of the gallery.
   - **Back to the gallery**: only in the *Print basket* and *Set aside* views; brings them back.
   - **Clear**: untick everything.
   - **Export**: while photos are ticked, the export button at the foot of the panel says *Export 3 selected photos* and writes only those; untick them all and it exports the whole view again.
4. Click **Done**, or press **Esc**, to leave select mode. Ticks are temporary: what counts is the area each photo is in.

<!-- shot: select | Select mode: ticked photos, the print basket and the set-aside pile -->

**Several folders:** ticks follow you from one folder tab to another ([FR-056](PRD.md#fr-056--folders-as-tabs)). Tick a few photos in one folder, click another folder in the sidebar and keep ticking; the bar shows the total and how many are in other folders, and *Print basket* moves them all at once.

**Reorder the folders** as browser tabs ([FR-107](PRD.md#fr-107--folder-tabs-in-the-order-the-user-drags-them)): press a folder and drag it up or down (or hold it a moment, then drag); the others make room, and **Esc** puts it back. With a folder focused, **Alt+↑** and **Alt+↓** move it one place. The order is saved with the project.

<!-- shot: tabs | Three folders as tabs: photos ticked in two of them, and the close button on a tab -->

In select mode, a double-click does not open the preview, and **Space works differently** (§4.3).

### 4.3 Quick-preview: look without opening (select mode only)

In select mode, **hold Space** over a photo to see it large, as it will print, with the gallery's print size, date stamp and info frame applied ([FR-059](PRD.md#fr-059--quick-preview)). **Release Space** to close it, like Quick Look on a Mac.

- It shows the photo under the mouse pointer; if the pointer is not over a photo, the last photo you ticked.
- The thumbnail appears at once and the full render replaces it a moment later.
- While Space is held: **← →** show the neighbouring photos, **Enter** ticks or unticks the photo shown, **Esc** closes.
- Nothing can be edited here. To change the crop, stamp or frame of one photo, open the normal preview (double-click, or **Enter** outside select mode).

Outside select mode, Space keeps opening the normal preview.

### 4.4 Looking again and exporting

- Click **Print basket** or **Set aside** in the sidebar to see only those photos. Change your mind with ↑ ↓ in the preview, or with select mode and **Back to the gallery**.
- Click **Workspace**, or a folder, to return to the gallery.
- **Export follows the view** (chapter 12), unless photos are ticked: then only they go out (§4.2). From *Print basket*, *Export* writes exactly the basket, with the size estimate above the button ([FR-053](PRD.md#fr-053--export-for-social-media)). From *Workspace* or a folder, photos set aside are never exported.

<!-- shot: manual-share-fill | Share online with Whole photo in a frame on: Square 1:1 and a white fill -->

<!-- shot: estimate | The size estimate above the export button, sharing for Facebook -->

<!-- chapter: size -->

## 5. Print size and sharpness

Choose the size you will print at, and Fotollection crops every photo to it and tells you whether each one is sharp enough ([FR-026](PRD.md#fr-026--resolution-warning), [FR-043](PRD.md#fr-043--custom-print-sizes), [FR-045](PRD.md#fr-045--original-aspect-ratio), [FR-067](PRD.md#fr-067--3-mm-border-on-every-print)).

1. In the **Print / export size** card, keep **Print** selected (for **Share online**, see chapter 12).
2. Open the size list:
   - the shops' sizes, grouped by market: **Europe (dm, Rossmann, CEWE)**, like *10 × 15 cm · 2:3*, **Japan (convenience stores)** and **Korea (Printing Box, labs)**; the market of the interface's language (or of the postcard's card) comes first;
   - **Original**: the photo's own ratio, with no crop;
   - **Custom**: sizes you added.

   Each size carries a badge for the photo selected in the gallery: **Sharp** (300 DPI or more), **Acceptable** (150–299 DPI, fine at arm's length) or **Pixelated** (under 150 DPI). Hover over it to see the DPI.
3. Under the list, a line says how large the selected photo prints sharp, and how large it is still acceptable.
4. Every photo is cropped to the size's ratio, **centred by default**. Choose what stays per photo in the preview (chapter 6).
   **Orientation** under the list lays the size **Portrait** or **Landscape** for the photo shown (or the ticked ones), whatever its own shape ([FR-120](PRD.md#fr-120--turn-the-print-size)): a portrait photo across a flat 15 × 5 strip, a landscape one on an upright 10 × 15. **O** does the same in the preview and in Simple mode. Square sizes, *Original* and the info frame's *Fit* keep their shape; collage sheets turn on their own (chapter 19).
5. **3 mm border** leaves a border 3 mm wide on every side, **White** or **Black** as you choose under the switch, cut into the photo: the print keeps the exact size of the shop's kiosk. With **Original**, no pixel is lost: the border goes round the whole photo, the short edge stays 10 cm and the long edge grows by 6 mm. Photos for social media never get it. With the info frame on, the border takes the frame's colour (chapter 9).

<!-- shot: manual-size | The print size list, a sharpness badge on each size -->

**A size of your own:** choose **Custom size…**, type a name (for example *Instax wide*), the width and height, and the unit (in or cm), then **Save size**. Each edge must be between 2 and 100 cm. The bin button next to the list deletes the custom size selected.

<!-- chapter: crop -->

## 6. Crop and straighten

Each photo is cropped to the print size's ratio, centred. Choose what stays, level a horizon or turn a photo, one photo at a time ([FR-006](PRD.md#fr-006--crop-to-print-ratio), [FR-044](PRD.md#fr-044--per-photo-overrides)).

1. **Quickly:** in the preview, **drag the photo** to move it inside the print.
2. **Precisely:** click **Crop** above the photo, or press **C**. In the crop editor:
   - **drag** to move the crop, and **double-click** to centre it again;
   - **zoom** with the slider, a pinch, the scroll wheel or **+** / **−**, up to 8×;
   - **Straighten** levels the horizon, ±15°: the slider, or **← →** by 1° (**⌥ ← →** by 0.1°). Double-click the slider to go back to 0°;
   - the labels show the printed size and the DPI, which turns orange or red when zooming in leaves too few pixels.
3. **Done** (or **Enter**) keeps it, **Cancel** (or **Esc**) leaves it as it was, and **Reset** centres the crop and sets the angle back to 0°.
4. **Turn** a photo a quarter with **Rotate left** and **Rotate right** above the photo, or **[** and **]**, in the gallery too.

<!-- shot: crop | Straightening a horizon in the crop editor -->

In the preview's size card, *Crop* says **Centred**, with **Adjust**, or **Custom · zoom n×**, with **Reset**. When the info frame is set to *Fit whole photo* (chapter 9) the whole photo is printed, so there is nothing to crop.

<!-- chapter: zoom -->

## 7. Looking closely: zoom

In the preview, the **zoom buttons** in the row above the photo show the zoom between **−** and **+** in the photo's own pixels, **100 % being 1:1** (at fit it reads how much of the photo's size you see, say 23 %); click the percentage to go between fit and 1:1; one pixel of the photo on one pixel of the screen ([FR-057](PRD.md#fr-057--zoom-in-the-preview), [FR-095](PRD.md#fr-095--a-develop-view-a-lightroom-user-can-read)); the last button goes back to fit. The same with the keyboard and the trackpad:

- **Click** the photo, or press **Z**, to go between fit and 1:1, where you clicked, as in Lightroom.
- **Scroll up or down with two fingers** (or the mouse wheel), **pinch** on the trackpad, or press **Cmd/Ctrl +** and **Cmd/Ctrl −**: the photo zooms about the pointer, up to 2:1. Fingers up zoom in.
- Zoomed in, **drag** the photo, or scroll sideways with two fingers, to move around it.
- **Cmd/Ctrl 0** or the fit button goes back to the whole photo.

The preview is first shown at a light size that any computer draws quickly. When you zoom past what it holds, a small spinner appears beside the zoom level, and a moment after you stop moving the part on screen is replaced by the **full-resolution** pixels, exactly as the exported file will have them. Only the visible part is loaded, so even a 32 MP photo stays light.

<!-- chapter: stamp -->

## 8. Date stamp

A date in the corner of the print, like a film camera's, taken from when the photo was shot ([FR-004](PRD.md#fr-004--date-stamp), [FR-033](PRD.md#fr-033--retro-film-date-stamp-and-stamp-presets)). It is on by default.

1. In the **Date stamp** card, the switch turns it on or off for every photo. The card is the same in Simple, Collage and Professional mode, with every choice below.
2. Choose:
   - the **format**: `2026-07-14`, `14.07.2026` or `'26 07 14`, the film-camera style;
   - the **corner**: *Bottom right*, *Bottom left*, *Top right* or *Top left*;
   - the **colour**: **White** or **Retro orange**;
   - the **size**: **Small**, **Medium** or **Large**, the same three in every mode. The size follows the print: larger on a larger print, and on a collage sheet each photo's stamp is half the sheet's, as two share it.
3. **Place on the date line** adds the town where the photo was taken, from its GPS, offline: as **City**, **+ code** (with the country code, *Prague, CZ*) or **+ country** (*Prague, Czechia*). A photo without GPS can get a place by hand (chapter 10).
4. **Line under the date**: a short text across the photo, up to 80 characters, printed in capitals without accents (for example *HELLO FROM LONDON*).

<!-- shot: stamp | Date stamp with the town from the photo's GPS -->

**One photo differently:** in the preview, the **Date stamp** card holds the same controls for that photo alone; it is then marked **This photo**. **Apply to all photos** makes this photo's stamp the one for every photo. In the panel, **Reset n photos with their own stamp** makes every photo follow the panel again. Both can be undone.

The date is the one from the camera, corrected by the camera clock (chapter 11) or set by hand (chapter 10).

<!-- chapter: frame -->

## 9. Info frame "Shot on"

A white or black bar under the photo with the camera's logo and settings, like the photos shared from phones ([FR-040](PRD.md#fr-040--exif-info-frame), [FR-065](PRD.md#fr-065--border-in-crop-to-fill), [FR-067](PRD.md#fr-067--3-mm-border-on-every-print)). It is off by default, and it is the same for every photo.

1. Turn on the **Info frame** card.
2. Choose how it fits the print:
   - **Crop to fill**: the print keeps its exact size, and the bar takes its place inside it; drag the photo in the preview to choose what stays. With **3 mm border** on (in the print size card, chapter 5), a 3 mm border in the frame colour runs on the top and sides, still inside the print size, like an instant photo;
   - **Fit whole photo**: the whole photo at the print size, framed like an instax print with a 5 mm border on three sides and the bar below, so the print comes out larger than the size chosen. A note says how large, so you can pick a paper that fits at the shop. With **3 mm border** on, the whole photo is fitted inside the size chosen instead, and the print does not grow.
3. Choose **White** or **Black**, the date format, and the font: *Inter (built-in)*, or **Import OTF/TTF…** to use your own ([FR-042](PRD.md#fr-042--custom-fonts)).
4. Under **Show**, tick what the bar holds: *Logo*, *Camera*, *Lens*, *Focal length*, *Aperture*, *Shutter*, *ISO*, *Photo style*, *Date*, *Place*.
5. With the logo shown, choose its **Logo colours** (*Classic*, *Brand* or *One colour*) and its **Logo size** (double-click the slider for 100 %).

<!-- shot: frame | The “Shot on” info frame with the camera's logo -->

<!-- shot: manual-frame | The Info frame card: fit, colour, font and the fields to show -->

**The camera's details:** in the preview, under the frame card, change what the bar says for this camera: **Camera name**, **Lens** (for a manual lens the camera cannot see), **Focal length (mm)**, **Aperture F** and **Photo style**, and the **Logo**: the bundled brand logo, **Text**, an **Image** (a PNG of your own) or **None**. A field left empty uses the photo's EXIF. These are saved for every photo from that camera.

<!-- chapter: dates-places -->

## 10. Dates and places

**Set them by hand** ([FR-032](PRD.md#fr-032--manual-date-and-place)), for scanned prints, a camera without a clock, or a photo without GPS:

1. **One photo:** in the preview, click **Set the date…** in *Captured* or **Set the place…** in *Location*.
2. **Many photos:** in select mode, tick them and click **Date and place…** in the selection bar.
3. Type a date and time, and type a town or city to pick it (accents and spaces do not matter: `ha noi` finds Hà Nội). Fill in only what you want to change, then **Apply**. The arrow buttons go back to the camera's time and to the photo's own GPS.

<!-- shot: manual-place-picker | Setting the place of a photo: typing three letters finds the town -->

The photos move in the grid, and the date stamp, the info frame, day folders and the exported copy's date follow. Everything is offline, every change is one step of Undo, and the photo file is never changed.

**Places from phone photos** ([FR-031](PRD.md#fr-031--borrow-gps-from-a-phone-or-gpx-track)): a camera without GPS (a Lumix GX9, for example) can take the place of a photo your phone took of the same scene a few minutes apart. Set the camera's clock first if it is off (chapter 11). In the settings panel's **Places** card, click **Find places…**, choose how far apart in time (5, 10 or 30 minutes) and **Look for places**. Sure matches get their place at once; the others are shown next to the phone photo, ticked, so untick the wrong ones and confirm. Sure matches are also filled in after every best-shot analysis. A borrowed place shows a pin with a tick on the thumbnail and *Borrowed* in the preview; it never replaces a place you set or the photo's own GPS, and Undo takes it back.

**Rename a place** ([FR-005](PRD.md#fr-005--location-stamp-offline)): the settings panel's **Places** card lists every place on the photos of the folders you chose, with its country and its photos. Click a place (or use its **⋯** or a right click, **Rename**) and type the name you want printed, like `Prague` for `Praha 1` or `Grandma's`; every stamp and frame with that place follows. The same menu's red **Back to the original name** shows once a place is renamed.

<!-- shot: manual-places | The Places card in the settings: every place on your photos, each with a name to print -->

### 10.1 Stars from Lightroom and other apps

When a folder you open was culled in Lightroom, Bridge, Capture One or darktable, the stars and rejects they saved in XMP sidecar files (`IMG_0416.xmp` or `P1000123.RW2.xmp` next to the photo) come in with the photos ([FR-058](PRD.md#fr-058--lightroom-compatibility-through-xmp)). The sidebar says how many. Your own stars and flags in a Fotollection project win over the sidecar, and the sidecar is never changed. Lightroom Classic writes sidecars only for RAW files, and only when *Automatically write changes into XMP* is on (or after *Metadata → Save Metadata to File*).

<!-- chapter: clocks -->

## 11. Camera clocks

A camera set to the wrong time, or still on the time zone of home, puts its photos in the wrong order next to your phone's, and stamps the wrong date ([FR-030](PRD.md#fr-030--camera-clock-offset)).

1. **From a photo (easiest):** open a photo from that camera, and in **Captured** click **Set the clock from a photo…**. Pick the photo from your phone (or another camera) taken at the same moment, then **Correct the clock**.
2. **By hand:** in the settings panel, **Camera clocks** lists every camera in the library. Type how much to add, like `+1:02:00` or `−0:45`, and press Enter. The arrow button sets it back.

Every photo from that camera moves at once, including photos added later: the grid order, best-shot groups, day folders, the date stamp and the exported copy's date. The preview still shows what the camera's clock said, and the photo file is never changed. Two bodies of the same model keep their own clocks when the camera records its serial number. The correction is saved in the project.

<!-- chapter: export -->

## 12. Exporting

Export writes new files for the lab or for sharing; your originals are never changed ([FR-008](PRD.md#fr-008--original-quality-export), [FR-009](PRD.md#fr-009--export-by-date), [FR-010](PRD.md#fr-010--metadata-privacy-on-export), [FR-053](PRD.md#fr-053--export-for-social-media)).

1. **What is exported** is what the gallery shows: the folder or folders selected, the filters (chapter 2), never the photos set aside. From the **Print basket** view, exactly the basket (chapter 4).
2. **For print or for sharing:** at the top of the *Print / export size* card, choose **Print** (full resolution, with the crop, stamp and frame of each photo) or **Share online**, then a share size:
   - **Original size, smaller file**: the same pixels, about half the file size or less;
   - **Facebook · 2048 px** or **Instagram · 1080 px**: the size each site keeps, so it is not shrunk again;
   - **Custom size**: 640–6000 px on the long edge.

   Shared files are in sRGB, so they look the same on every screen.

   **Whole photo in a frame**, under the share size, keeps every photo whole for a feed of one shape ([FR-075](PRD.md#fr-075--fit-a-shared-photo-whole-into-a-ratio)): pick a ratio (**Square · 1:1**, **Portrait · 4:5**, **3:4** or **2:3**, **Landscape · 3:2** or **16:9**, **Story · 9:16**, or **Custom ratio…** with its two numbers), then the fill: **White**, **Black** or **Custom**, with a colour picker and its code. Each photo sits in the middle and nothing is cut off; on Instagram the frame is 1080 px wide. Prints never get it: they keep their print size.
3. **The export dialog** ([FR-093](PRD.md#fr-093--the-exports-options-in-one-small-dialog)): click **Export n photos** at the foot of the panel. A dialog opens, laid out as Lightroom's: presets on the left (**Prints · original size**, **Facebook**, **Instagram**, **Share · original size**, **Share · custom size**), and every choice on the right:
   - **Where:** the folder (**Choose…**), **One folder** (every file straight into it) or **By day** (a folder for each day, such as `2026-07-14`), and, with several folders shown, **Together** or **Separately** (each in a subfolder with its name); Turn on **Put in a subfolder** and type its name to keep this export apart inside the folder, before the day folders. **If the file exists** chooses what happens on a second export: **Add a number** (`_1`, `_2`, the default), **Skip the photo**, or **Replace the file**, with a red warning, since the old file cannot be brought back.
   - **File:** the **Quality**, from 60 to 100 ([FR-092](PRD.md#fr-092--export-quality-on-a-slider-with-a-live-estimate-and-a-print-verdict)). The size estimate follows the slider, and a badge says what the quality is good for, measured on real prints: **Prints beautifully** from 90, **Prints well** from 75, **Screens only** below. A preset sets its own quality (90 for prints, 88 for Facebook and Instagram); **Limit the file size** (for a lab's upload or an email) writes each file at the chosen quality if it fits, else at the highest quality that does, never below 60; the result says how many are still over it ([FR-105](PRD.md#fr-105--limit-the-file-size)).
   - **File name** ([FR-104](PRD.md#fr-104--file-names-as-lightrooms-templates)): **Original name** (the default), **Date - original name**, **Custom text - number**, **Custom text - date - number** or **Date - number**, with the custom text and the first number when the name uses them. **Example** shows the first name the export will write.
   - **Size**, as above.
   - **Metadata:** what the files keep: **Camera** (camera, lens, exposure and date, the default), **Date only**, or **Nothing**. The GPS position is always removed.
4. Click **Export n photos** in the dialog. A bar in the panel shows the progress, and **Cancel** stops it; when it is done, a green box says how many photos went where, with **Open folder**. Cancelling: the photos already exported stay, and a file half written is removed. A photo that cannot be exported is skipped, and the summary says how many failed.
5. **Don't ask again:** tick it in the dialog, and from then on **Export** exports at once with the same choices; the panel says them under **Export options…** (for example *Print · by day · quality 90*), and that button opens the dialog. **Settings → Export** holds the same choices and **Ask every time**, to bring the dialog back. The folder, the quality and the rest are kept on this computer; if the folder is gone (a card or drive taken out), the export stops and says so.

<!-- shot: estimate | The size estimate above the export button, sharing for Facebook -->

With **By day**, the files go into one folder per day, named by the date (`2026-07-14`), and `undated` for photos without a date. Shared files go into a `Share` folder either way. Unless you chose otherwise above, a file never overwrites another: a second copy gets `_1`, `_2`. The **GPS position is always removed**, whatever the metadata choice, so a shared photo does not give away where you live.

**One photo:** in the preview, **Export** above the photo (**⇧⌘E**) opens the same dialog for that photo, and the *Print and export* tab shows the progress.

<!-- chapter: projects -->

## 13. Projects, autosave and undo

Everything you do (stars, flags, the basket, crops, stamps, dates and places, camera clocks) is saved by itself as you go, and comes back when you open the app again ([FR-023](PRD.md#fr-023--projects-autosave-and-undo)). A project keeps one piece of work under a name, to open again later or on another computer.

1. The **Project** block at the top of the sidebar shows the project's name; a dot means *Edited*. Double-click the name to rename it.
2. Its four buttons: **New project**, **Open project…**, **Save** and **Save as…**. The same are in the *File* menu on a Mac, and on **Cmd/Ctrl+N**, **Cmd/Ctrl+O**, **Cmd/Ctrl+S** and **Shift+Cmd/Ctrl+S**.
3. A project is a `.fotollection` file. It holds your edits and settings, with the fonts, logos and LUTs it uses, but not the photos: it points to their folders, so a project copied together with its photos opens the same on another computer. When its folders were moved or renamed, **n folders could not be found** offers **Locate…** for each, or **Later**.
4. **New project** first asks for its name (**Create** or **Cancel**; left empty, it stays *Untitled* until you save it). Each project keeps its own print size, date stamp, look and frame: opening one never changes this computer's settings, and a new project starts from the defaults you set in **Settings → General → New projects** with **Use this project's settings**.
5. Leaving a project with changes asks **Save changes to "…"?**: **Save**, **Don't save** or **Cancel**. An untitled project that holds photos always asks, since it is kept nowhere else.

<!-- shot: manual-project | The Project block: the name, and the buttons to start, open and save a project -->

**Undo** takes back the last change with **Cmd/Ctrl+Z**, and **redo** brings it back with **Shift+Cmd/Ctrl+Z** (or **Cmd/Ctrl+Y**), up to 200 steps. On a Mac they are in the *Edit* menu too.

<!-- chapter: raw -->

## 14. Camera RAW

Fotollection opens the RAW files of most cameras as they are, with no conversion to DNG: RW2 (Panasonic), CR2 and CR3 (Canon), NEF (Nikon), ARW (Sony), RAF (Fujifilm), ORF (Olympus, OM System) and DNG ([FR-016](PRD.md#fr-016--raw-input)).

- Open the folder as usual. Thumbnails and best-shot suggestions appear as fast as for JPEG, because they use the small preview every camera stores inside its RAW files.
- The print preview develops the full photo the first time you open it, which takes about a second; changing a setting afterwards is instant. The export develops each RAW the same way.
- The develop is Fotollection's own for every camera with a Bayer sensor (on a Mac, Panasonic and Olympus files are developed by macOS, for its lens corrections; Fujifilm X-Trans by the built-in reader). Fotollection prepares prints: it does not replace Lightroom, but a RAW goes further in it than a JPEG.
- **Deeper RAW edits.** On a RAW photo, *Brightness*, *Highlights*, *Shadows*, *Warm / cool* and *Tint* work on the camera's own data before the picture is finished, as in a RAW editor: pulling the highlights down brings back detail near white, and the shadows lift with less banding. Where the camera clipped a sky, a lamp or a cloud, its colour is rebuilt from what the sensor still saw, so pulling *Brightness* or *Highlights* down brings back a blue sky, not a grey patch. (On a Mac, Panasonic and Olympus RAW are developed by macOS and have less room above white.)
- **RAW colour.** A RAW photo opens **Neutral**: the sensor's colours with the camera's exposure and a gentle curve, a calm start for your own look. In its colour cards (the preview, or a photo picked on a collage sheet), the *RAW colour* card turns it **Like the camera's JPEG**, with the contrast and colours the camera showed on its screen; *Apply to all RAW photos* does it for every RAW. The grid's thumbnails always show the camera's own preview. A project saved with an earlier version keeps the camera's look for its RAW photos.
- **On Linux**, RAW opens through the reader built into Fotollection, with nothing to install.
- **On Windows**, RAW also opens through the reader built into Fotollection, with nothing to install ([ADR-0029](adr/0029-raw-through-rawler-then-our-own-decoder.md)). If Microsoft's *Raw Image Extension* is installed, the system's codec is a last fallback for a file the built-in reader cannot open.

<!-- chapter: open-with -->

## 15. Opening a photo from Finder, Explorer or your file manager

Fotollection can be the app that opens a photo you double-click ([FR-054](PRD.md#fr-054--open-photos-with-fotollection)). It never makes itself the default: you choose it.

- **Once:** right-click a photo → **Open With** → **Fotollection** (macOS), or **Open with** → **Fotollection** (Windows). On Linux, with the `.deb` installed, right-click → **Open With** → **Fotollection** in Files, Dolphin or Nemo; the AppImage is not listed there unless a tool such as AppImageLauncher registers it.
- **Always:** on a Mac, select a photo, press Cmd+I, choose Fotollection under *Open with* and click *Change All*. On Windows, choose **Open with** → **Choose another app**, pick Fotollection and tick *Always use this app*.

The photo opens in the preview straight away. Its folder becomes a tab in the sidebar, with only that folder's photos (not its subfolders), so **← →** go through the folder. Everything works as in any tab: stars, the print basket, crops, export. Click **×** on the tab when you are done; the photos stay on your disk. Opening another photo while Fotollection is running brings the window forward with that photo.

<!-- chapter: camera -->

## 16. Shooting with a camera connected

With a camera plugged in by cable, Fotollection shows what it sees and takes the photo ([FR-062](PRD.md#fr-062--live-view-from-a-camera), [FR-063](PRD.md#fr-063--tethered-capture-over-usb)). For now this works on Windows, with the Sony a6400; the Linux version has no camera capture ([ADR-0034](adr/0034-linux-lean.md)). Other Sony bodies of the same years may work, but they are not checked yet.

1. **On the camera:** *MENU → Setup → USB Connection → PC Remote*. Plug in a data cable and turn the camera on. Close Imaging Edge Remote, since only one app can drive the camera at a time.
2. **Click the camera button** next to *Open folder* in the sidebar. The capture screen opens.
3. **The capture screen:**
   - **The live view.** If a print size is chosen, its shape is drawn over the live view, so you see what stays after *Crop to fill*.
   - **The settings bar** under the live view shows ISO, shutter speed, aperture and file format.
   - **The panel** steps ISO and shutter speed with − / +, and switches between JPEG and RAW (the camera may keep the old format for one more shot). Set the aperture on the camera or the lens.
   - **Capture**, or **Space**, takes the photo. The camera focuses first, so a shot takes about a second. If it cannot focus, the screen says so. One photo at a time: pressing again (or holding Space) while a shot is on its way does nothing.
   - **The shots** line up under the live view, newest first. Click one to open it in the preview.
4. **Close the screen** (Esc). You are in the session's tab, with all its shots. A notice above the grid offers:
   - **Save all…**: choose a folder. The photos move there, nothing is overwritten, and your crops, stamps and ratings stay. If the folder already holds files (Pictures, for one), the photos go into a new folder named after the session inside it.
   - **Delete photos**.

   Until you choose, the photos stay in Fotollection's own data. Closing the tab asks first, and so does **quitting the app**: *Save all…*, *Delete photos* or *Cancel*. If Fotollection ever closes without asking (a crash), the session comes back as a tab the next time it starts.

   Unplugging the camera or turning it off also closes the screen and shows the session's tab.

**RAW shots** are read by Fotollection's built-in RAW reader, so they show in the tab like JPEG ([ADR-0029](adr/0029-raw-through-rawler-then-our-own-decoder.md)); on Windows this is being checked on a PC without Microsoft's Raw Image Extension.

<!-- chapter: updates -->

## 17. Updating to a new version

Fotollection looks for a newer version once when it starts, and when you ask ([FR-021](PRD.md#fr-021--manual-updates), [FR-061](PRD.md#fr-061--check-for-updates), [FR-103](PRD.md#fr-103--check-for-updates-at-start-never-download-unasked)). Nothing is downloaded until you choose; offline, nothing happens.

1. **At start:** if a newer version is out, a small window says so, with **What's new**, **Download** and **Later**; it closes only with one of them. A red box inside it means your version has a serious fault fixed since: please update. To stop the check, turn off **Check for updates when the app starts** in **Settings → Updates**.
2. **Any time:** open **Settings** (the gear at the top of the sidebar, or the version number at the foot of any panel), then **Updates**: the version found at start is already there, with its red box if any; otherwise **Check for updates**.
3. If a newer version exists, click **Download the installer**: your browser downloads the right one for your computer.
4. Install it over the current version. Your settings, camera profiles and projects stay.
   - **Mac:** open the disk image and drag Fotollection into Applications, then choose **Replace**.
   - **Windows:** run the `-setup.exe`; keep the first choice, *Uninstall before installing*. If you installed with the `.msi`, update with the `.msi`: mixing the two leaves two copies.
   - **Linux AppImage:** the button downloads the new AppImage; make it executable (`chmod +x`) and use it in place of the old file.
   - **Linux `.deb`:** the button opens the release page; download the new `.deb` and run `sudo apt install ./Fotollection_*_amd64.deb` (`_arm64.deb` on ARM).

The **cache**, the memory the previews use and *Instant previews* are in **Settings → RAM & cache** (chapter 23).

**Something wrong, or an idea?** Open **Settings → Report a problem**, then the red **Report a problem or an idea**: it opens the project's page for problems and ideas on GitHub, in your browser ([FR-069](PRD.md#fr-069--report-a-problem)). Say what you did and what you saw, then click **Copy diagnostics** and paste it into the report: it holds your version, your system and the last error codes.

**An error code.** Every error message ends with a code such as `ERR-IMG-0006`. The first letters say what kind of problem it is: `IMG` the photo file itself, `FS` a file or folder the app could not read or write, `EXT` a codec missing from the system, `DRV` the camera's connection, `CFG` a setting, font or logo, `EXP` the export, `NET` *Check for updates*, `RUS` the app itself. The × on an error hides it; it comes back only if the same thing goes wrong again on a new try. Each code is explained, with what to do, in [ERROR_CONTROL.md](ERROR_CONTROL.md). The app keeps a small log of these errors on your computer (no photos, places or file names) only so *Copy diagnostics* can quote them; it sends nothing.

<!-- chapter: simple -->

## 18. Simple mode

*New in v0.9.0.* The shortest way from a folder to prints: look at each photo once, keep it or drop it, then export what you kept ([FR-048](PRD.md#fr-048--simple-collage-and-professional-modes), [FR-050](PRD.md#fr-050--print-basket)).

1. Click **Simple** at the top of the sidebar, and open a folder if the library is empty.
2. The first photo fills the middle, **as it will print**, with your print size, date stamp and border.
3. Press **↑** or click **Keep**: the photo goes into the print basket, and the next one comes.
4. Press **↓** or click **Drop**: the photo is set aside, never deleted, and the next one comes.
5. **← →** step back and forward without deciding. **Cmd/Ctrl+Z** undoes the last keep or drop. **P** / **X** / **U** flags and **[** / **]** quarter turns work as in the preview.
   - **Looks**: the strip under the photo shows it through each look, each with its number. Press **0**–**9** (0 is Original, then your own looks, then Fotollection's) or click a tile to choose its colour, then **↑** to keep it: colour and choice in two keys. In the panel, **Amount** makes the look lighter (100 % by default) and **Favourites** has the four everyday sliders. Here the number keys choose a look; they do not rate.
6. The bar above the photo counts where you are, and how many you kept and dropped.
7. In the panel on the right, choose **Print** or **Share online**, the **print size**, the **3 mm border** and the **date stamp** (format, corner, colour, size, place and your own line, as in Pro), then **Choose destination…** and **Export**: it saves the photos you kept.

<!-- shot: simple | Simple mode: the photo as it will print, Keep and Drop, and Export of the kept photos -->

A photo kept in Simple mode is in the print basket in Pro too, so you can switch to Pro at any time to crop or frame a photo, and come back.

<!-- chapter: collage -->

## 19. Collage mode

*New in v0.9.0.* Two photos on one print, like a half-frame film camera put two frames on one negative: a 10 × 15 print holds two 10 × 7.5 photos, so a set costs half as much ([FR-035](PRD.md#fr-035--multi-photo-layouts)).

1. Click **Collage** at the top of the sidebar. Choose what to put on sheets in the sidebar, usually the **Print basket**.
2. The photos are paired in order, 1 + 2, 3 + 4…, and each sheet shows as it will print. An odd last photo leaves the other half white.
3. **Sheet size**: the print size, 10 × 15 for example; Original is not offered, as a sheet needs a fixed size. The sheet is split in half across its long edge and turns to suit its first photo: two landscape photos one above the other, or two portrait photos side by side. The **turn** button on a sheet, or **R**, turns it the other way. **White** or **Black** under *3 mm border* colours the paper round the photos as well as the border. Under the size, **Sheet** says how many pixels the two photos make together and **Prints at** how sharp the sheet prints: its DPI and *Excellent*, *Good*, *Fair* or *Too low*, as sharp as the less sharp photo, so neither is enlarged ([FR-087](PRD.md#fr-087--how-large-a-collage-sheet-prints)).
4. **Two photos per sheet**:
   - **Fill each half**: no white at all. Each photo fills its half (7.5 × 10 on a 10 × 15) and the two meet edge to edge; crop each photo (step 7) to choose what stays, by dragging and zooming. The settings below, the cut line included, are then hidden.
   - **Photo ratio**: each photo's own (**Photo**), the sheet's (**Sheet**, 2:3 on a 10 × 15), **4:3** or **1:1**. The rest of the half stays white.
   - **Photo size**: the app suggests the largest size that leaves 5 mm of white round the photo, for example 6 × 9 cm for a 2:3 photo in a 7.5 × 10 half. Type another size if you like; with the **lock** on, one edge gives the other. **Use suggested size** goes back.
   - **Cut line**: a thin line between the photos, to cut the print in two. Off, there is no line, and the photos keep the white between them.
   - The note under them gives the photo's size, the part left inside the **3 mm border** (chapter 5) and its sharpness.
5. **Reorder:** drag a photo onto another photo to swap them, or onto an empty half to send it to the end. **← →** choose a photo, **⌥/Alt ← →** move it one place. Reordering starts every sheet the way its first photo suits, and a photo added later joins at the end.
   - **Auto-rotate** (the wand above the sheets), for prints you cut in two: every sheet turns landscape and each photo turns to stand, so no standing photo sits next to a lying one. **Revert** brings every sheet and photo back to its own orientation. Each is one undo step. The **ⓘ** button next to the count lists the keys.
6. **Choose the photos to print**, as in the gallery (chapter 4): **Select** ticks whole sheets with a click, both photos at once, framed as one (**Cmd/Ctrl+A** all, **Enter** the chosen sheet), and the bar puts their photos in the **Print basket**, sets them aside or brings them back. While sheets are ticked, the export button says *Export 2 selected sheets* and writes only those. Photos in the basket carry its badge. Choose **Print basket** in the sidebar to make sheets of those photos only.
7. **Preview:** double-click a sheet, or press **Enter** or **Space**, to open it large in the preview, as a photo opens from the gallery. There:
   - the sheet opens with no photo chosen, exactly as it prints. Click a photo (or **1**, **2**) to choose it, and click it again (or **Esc**) to let go;
   - **← →** go to the other sheets; with a photo chosen, **↑** puts it in the print basket and **↓** sets it aside (or the basket button next to it), and the zoom buttons or **Cmd/Ctrl + / −** zoom in;
   - the row above the sheet holds, as above a photo: undo and redo, the chosen photo's copy, paste and reset, then **Crop**, **Turn the sheet** and **Rotate photo**, and zoom;
   - **Crop** (or **C**, or the crop button next to a photo) crops and straightens the chosen photo for its place on the sheet; this never changes its print, and Reset centres it;
   - **Turn the sheet** (**R**) turns it the other way;
   - **J** (or ⚠ on the histogram) marks both photos' blown pixels in red and blocked ones in blue, never the paper or a postcard's card; with a photo chosen, **W** (or the pipette) and a click on something grey in that photo set its warmth and tint, as one step (a click on the other photo or the paper is refused; **Esc** cancels);
   - **Rotate photo** (**⇧R**) turns the chosen photo a quarter in its half, on this sheet only, and the sheet stays as it is (**Turn the sheet** turns the sheet): when a landscape photo shares a sheet with a portrait one, it then fills its half instead of sitting small in the middle. Its own print does not change;
   - the panel lists the two photos, holds the same *Two photos per sheet* and *Date stamp* cards, and **Export this sheet** saves this one sheet. Under *Line under the date*, turn **Same on both photos** off to type a line for each photo; the rest of the stamp stays the same for both;
8. **Export** in the panel writes one file per sheet, named after its two photos (for example `P1000123+P1000124.jpg`), in the first photo's day folder when you export by day.

<!-- shot: collage | Collage mode: sheets as they will print, with the photo ratio, the suggested size and the cut line -->

<!-- shot: manual-collage-preview | A sheet’s preview: the sheet large, its two photos, the Two photos per sheet card and Export this sheet -->

Every change is one undo step. The date stamp prints on each photo, with its place and your own line if you chose them; the info frame is not used on sheets. Collage mode also makes postcards: chapter 20.

<!-- chapter: postcards -->

## 20. Postcards

*New in v0.9.4.* A kiosk print becomes a postcard you can post: one photo on one half, the back of a postcard on the other ([FR-073](PRD.md#fr-073--postcard-sheets)).

1. In Collage mode, turn on the **Postcard** switch in the bar above the sheets, next to **Select** (off goes back to two photos a sheet). Each photo now makes its own sheet: 50 photos are 25 sheets of two, or 50 postcards. The **Postcard** card appears in the panel.
2. **Orientation**: **Landscape** puts the photo on the left and the card on the right; **Portrait** puts the card on top and the photo below. A dashed **stamp box** sits at the top right, smaller than most stamps so the stamp hides it, and the band across the top stays free for more stamps or a long label printed at the post office. The **writing lines** sit together at the foot: **3 lines** or **4 lines** for the message, then 3 for the address, one under the other on a landscape card and side by side on a portrait one (message left, address right).
3. The photo half works as before: ratio, size, *Fill each half*, the 3 mm border, the date stamp, **Crop** and **Rotate photo** in the preview. A postcard has no cut line and does not turn; Auto turn is hidden.
4. **Recipient** and **Message**, the cards under it, or leave the lines blank to write by hand. Choose a postcard (click it, or open its preview) and type its address in **Recipient** (up to 200 characters; on its 3 lines, or 4 smaller ones in the same room when it is long, 5 on a portrait card) and its **Message** (up to 400 characters, on the top lines). **B**, *I* and U under each set that part bold, italic or underlined on every card, with how many characters are typed beside them. The Message card sets how every postcard prints its text: **Typed text**, **Typewriter** (the face *Xanh Mono*), **Handwriting** (*Patrick Hand*) or one of your own (**Import OTF/TTF…**, as in chapter 9), which has the letters of every European language written in Latin script (Greek or Cyrillic come from the app's other font), so a copied address prints as typed; **Size**, small, medium or large; **Ink**, **Black**, **Blue**, **Sepia** or **Red**; and **Credit line (optional)**, a small line at the foot of every card, for example *Photo © Anna Schmidt*. What does not fit its lines is left out of the print, as the preview shows, and a red **!** marks the card in the grid and in its preview, and the part that is cut: shorten it, or choose a smaller size. **Postal use**, in the *Postcard* card and on by default, keeps the foot of a landscape card empty for the post's sorting code (15 mm): the photo ends at a thin line across the card, "postal use" runs along the foot in seven languages, and the address stops 15 mm from the right edge; on a portrait card the strip runs along the right edge instead, the stamp box left of it. Turn it off for a card you keep, and the lines run to the foot. A postcard prints on white paper, its 3 mm border white.
5. **Export** writes one file per postcard, named after its photo (for example `P1000123-postcard.jpg`).

**Three cards for what is written** ([FR-136](PRD.md#fr-136--the-postcard-tab-in-three-blocks)). Under the *Postcard* card, the panel and the preview's Postcard tab show the same three cards, in this order: **Sender** (Japanese and Korean cards, folded until **Print a sender** is on; each card has its own sender, the computer's one printing on a card without one, and the red ↺ removes the sender from the ticked cards or from every card, after a question), **Recipient** and **Message**. The Message card also sets how every postcard prints its text (font, size, ink, credit).

**One address or message for a whole set** ([FR-077](PRD.md#fr-077--one-address-for-many-postcards), [FR-133](PRD.md#fr-133--assisted-address-entry-where-the-posts-data-is-standardised)). Type the message or the recipient on one card; under it, a note says how many other cards have none yet: **Use for them** puts it on each, in one step that **Cmd/Ctrl+Z** undoes, and **Use for all N** replaces the others' own too. With postcards ticked in select mode, it goes to the ticked ones only. This works for the message, a European address, a Japanese or Korean recipient and a card's sender alike. **Recent addresses** lists the last European ones typed on this computer, the one on this card marked: click one to put it on the card, or × to forget it.

**The address book** (AddAssist 1.1, [FR-133](PRD.md#fr-133--assisted-address-entry-where-the-posts-data-is-standardised)). At the top of the Recipient card, ☆ saves this card's recipient under a name you choose (up to 100 recipients); **Address book** lists the saved ones for this kind of card and, on a Japanese or Korean card, the recipients used last. Click one to put it on the card, or × to remove it. The book and the recent addresses stay on this computer: never in a project file, in a `.fotosettings` only when you tick *Include saved and recent addresses*, and **Erase data…** removes them.

<!-- shot: manual-postcard-apply | The Recipient card: the address typed, and the note with Use for them under it -->

<!-- shot: manual-postcard-recent | Recent addresses to pick from, the one on this card marked -->

**Japanese and Korean cards** ([FR-130](PRD.md#fr-130--the-japanese-postcard), [FR-132](PRD.md#fr-132--the-korean-postcards-address-side-and-koreas-print-sizes)). With the app in 日本語 every postcard is a はがき (100 × 148 mm); in 한국어 a 우편엽서 (4 × 6 in, **Landscape**, or **Portrait** at Korea Post's non-standard rate); in English and Vietnamese **Card for** in the *Postcard* card chooses Europe, Japan or Korea. A はがき is written top to bottom when upright (**Portrait**), across when **Landscape**: the stamp box, the seven red postal-code boxes with your code written in them, the address, the name with 様, and 「郵便はがき」 while **Postal use** is on; a short message goes under the photo; a longer one goes to the card's ruled message box (通信欄 / 통신란) when the address side has room, apart from the address as Japan Post asks. A Korean card has 「우편엽서」, the 우표 box, the recipient low on the right with five code boxes, and keeps Korea Post's 17 mm blank for its machines, a line and 「우편물 처리 영역」 just above it; its **Typed text** is **Nanum Pen** or **Gaegu**. **Sender**, off by default, prints your sender on the Japanese or Korean card, each card its own (the Sender card above). Print on photo paper of 300 g/m² or less.

**AddAssist** ([FR-133](PRD.md#fr-133--assisted-address-entry-where-the-posts-data-is-standardised)) fills a Japanese or Korean address from the post's own data, offline: with **Assisted** chosen, type the postal code (Japan's in two parts, 123 – 4567, the cursor moving on by itself; Korea's five digits) and press **Enter**, or search by place under it (Japan: *matsudo*, まつど or 松戸; Korea: *세종대로 175* or *sejong-daero 175*, which also finds the building's code); a small box shows the address found, or the places to pick from when a code covers several. Then type only the block or building number and the name (and in Korea 귀하 if you want it). **By hand** shows every field to type. **Print the address in Latin letters** prints the places in romaji or Revised Romanization; what you type prints as typed, a Vietnamese name with its accents. In a postcard's preview, the panel's **Postcard** tab (✉) holds the card and its text, and **Print and export** the size, the date stamp and the export.

**Writing by hand.** A print's face is a coating that many pens do not take. Use a fine permanent marker (Sharpie Ultra Fine, edding 400, Stabilo OHPen S), try it in the stamp box first, and let it dry for about a minute; ballpoint pens often skip and gel or fineliner pens smear. Typed text has none of these problems.

**Posting it.** A 10 × 15 print is 15.2 × 10.2 cm. Deutsche Post takes postcards from 14 × 9 to 23.5 × 12.5 cm, at least 1.4 times as long as wide, on 150–500 g/m² (photo paper is about 240). Magyar Posta's guide names A6 (10.5 × 14.8 cm) as the postcard format and asks that a picture postcard not be made on photo paper. Česká pošta has no postcard class in its terms: a card goes as a letter (at least 14 × 9 cm, 180 g/m²). The post prints a sorting code in the 15 mm at the foot, which must take the ink: on glossy photo paper it can smear or be printed over the address instead, so matte or lustre paper is safer; ask at the counter when in doubt.

**Glossy paper and the post.** The postmark on the stamp itself is fine, as a stamp is paper, but where it runs onto the glossy coating its ink may smear before it dries, and sorting machines can scuff the photo's face. If the shop lets you choose, print postcards on **matt** paper; use a self-adhesive stamp, as a gummed one may not hold on the coating; or post it in an envelope, as a letter. Try one card before sending a whole set.

<!-- shot: manual-postcard | Collage mode with Postcard on: trams by night in Prague, each print one photo filling its half and a postcard back with a stamp box and writing lines -->

<!-- shot: postcard-night | A postcard’s preview: a night tram, the typed message and address to the National Museum, the Recipient and Message cards -->

<!-- chapter: colour -->

## 21. Colour: Looks, Faves and Tools

<!-- shot: window | Looks under the photo, Presets & LUTs on the left, the colour cards on the right -->

- **Looks** are a strip under the photo, over the filmstrip (its header **Looks** folds it away): each look is a tile of your photo through it, so you see the colour before you choose. The **Looks** card on the right keeps **Amount** and **LUT strength** (once the photo has a colour); **Presets & LUTs** on the left, between the Navigator and History as in Lightroom, lists your own looks, LUTs and Lightroom presets in groups that fold (a filter appears once the list is long). **+** saves the photo's look, or imports presets (Lightroom `.xmp`, `.lrtemplate` or a `.zip` of them) and LUTs; after an import, a note says how many came in and which settings of theirs no look can hold (clarity, sharpening…). Point at a row to see the look on the photo before you click. **⋯** on a row, or a right click, renames it, updates it with the photo's current colour, moves it to another group or removes it. LUTs and presets are in Pro and Collage modes; Simple shows the built-in and saved looks. Click one to give the photo that look; **Amount** sets how much of it. **Save as look** keeps the photo's look under a name of yours, to use on other photos; your looks come right after Original on the strip and in **Presets & LUTs**; a right click on one (or **⋯** in the list) renames or removes it. **Import LUT…** adds a `.cube` or HaldCLUT file (from LUMIX Lab or elsewhere) to your looks, with its own **LUT strength**; a LUT made for V-Log video says so. The ↺ on the card's title gives the photo its original colour back; with no photo of a collage sheet picked, both photos. In Simple mode the looks are a strip under the photo: one click each.
- **Many photos at once** ([FR-114](PRD.md#fr-114--a-look-lut-or-preset-given-to-many-photos-at-once)): in Pro mode's gallery, and in Collage mode too ([FR-137](PRD.md#fr-137--looks-luts-and-presets-in-collage-mode)), the right column has two tabs, **Colour** and **Print and export**. In **Colour**, pick a look, a LUT or a Lightroom preset (the **+** imports them here too): it shows on the photo picked in the grid; set its **Amount**, then **Apply to … photos** gives it to the ticked photos, or to every photo shown when none is ticked. Photos that already have a colour of their own are asked about once (**Apply to all** or **Keep theirs**); crops and date stamps stay. **⌘Z** undoes the whole batch. The red **↺** on the card's title brings the same photos back to their original colour, after a question. In the photo preview, the **Looks** card names the look in use (*Original*, a look's name, or *Custom* once a slider moves it); **+** beside its ↺ keeps a custom colour as a look of your own, shown on the strip right after Original, and a right click on one of your looks there renames or removes it (Fotollection's own looks stay). The grid shows each photo with its colour; while a batch's thumbnails are coloured, a bar over the grid shows it.
- **A sheet's preview, in Collage mode** ([FR-137](PRD.md#fr-137--looks-luts-and-presets-in-collage-mode)): as the photo preview, its left column holds **Presets & LUTs**: **+** imports a look, a LUT or a Lightroom preset, pointing at one shows it on the sheet, and a click gives it to the photo picked (**1** or **2**) or, none picked, to both. A window under 1400 px folds the column: the first button of the toolbar, **Show it now** in the note at the top of the right column's **Edit** tab, or **Tab** brings it back.

These cards change a photo's colour slider by slider (Faves, the Color mixer and Tools), under **Print / export size**, in the previews only: open a photo (or a collage sheet) to change its colour. They change that photo only, as its date stamp does, and **Apply this look to all photos** makes its look everyone's.

- **Favourites** shows four sliders: **Brightness**, **Contrast**, **Warm / cool** and **Saturation**. **More** adds **Highlights**, **Shadows**, **Tint** and **Vibrance**. Hover a slider to read what it does; double-click it to put it back to 0. A press just above or below the bar still takes it, and a click on a slider's name lets the ← and → keys move it (by 1, by 10 with Shift).
- **Colour mixer** (in the photo preview and a collage sheet's, not Simple mode): pick **Hue** (toward its neighbours), **Sat** (stronger or greyer), **Lum** (lighter or darker) or **All** at the top, then move the slider of each of the eight colours; each track shows the colours it moves between, and ↺ on the title resets all of them. A Lightroom preset's colour settings show here and can be changed.
- **Tools** is folded at first; click its title to open it. **Dehaze** takes the haze out of a far view (+) or lays a soft haze on (−); **Fade** lifts the blacks, **Tint the shadows** and **Tint the highlights** lay a colour over the dark and the bright parts (with **Balance** between them), and **Black and white** turns the photo grey through a filter: red darkens a blue sky the most, green lightens leaves. **Grain** lays film grain on the photo, strongest in the midtones, and **Grain size** sets it from fine to coarse in millimetres on the print, so a 10 × 15 and a 20 × 30 show the same grain; **Vignette** darkens (−) or lightens (+) the corners of the cropped photo. A Lightroom preset's grain and vignette arrive here.
- A folded card says how many of its sliders are set ("Tools · 2 changed"); the ↺ on its title resets the card.
- In the preview, **Before** (or the **\\** key) shows the photo without its look; press it again to come back. Or press and hold the photo, as on an iPhone: the original shows while you hold, your colour comes back when you let go. In a collage sheet's preview, hold **Before** in the toolbar instead: the chosen photo, or the whole sheet, shows without its colour. The arrow beside it opens Lightroom's other views ([FR-096](PRD.md#fr-096--before-and-after-side-by-side)): **Side by side** (**Y**), **Split, left and right** (**⇧Y**: one photo, before on the left of a line you drag, after on the right), **Top and bottom** (**⌥/Alt Y**) and **Split, top and bottom**. Both sides zoom and move together and stay sharp at 1:1; the same key again, or **Esc**, goes back to the photo alone.
- The date stamp, the info frame and the border are never tinted, and a photo with nothing set prints exactly as before.
- **In Collage mode**, open a sheet's preview: its right column has two tabs, as the photo preview, or three on a postcard sheet: **Edit** (the photos on the sheet, then the colour), **Postcard** (the card and its text) and **Print and export** (the sheet's size, cells, date stamp, export). The looks are a strip under the sheet (its header **Looks** folds it). Click a photo on the sheet (or press **1** or **2**) to change its colour alone. With none picked, **Whole sheet** (or **0**, or **Esc**, or a click beside the photos) changes both photos at once: they get the same look, in one undo step; a note says when their colours differ before you start (v0.14.0).
- **Copy, paste and reset** ([FR-097](PRD.md#fr-097--settings-from-one-photo-to-others-and-reset)), as in Lightroom: the three buttons after undo and redo above the photo. **Copy settings** (**⇧⌘C**) asks what to take: the colour look, the RAW look, the crop position (with its straightening) and the date stamp (with its line). **Paste settings** (**⇧⌘V**) gives them to the photo shown; with photos ticked in the gallery, it asks *This photo* or *N ticked photos* (**⌥⇧⌘V**, Lightroom's *Sync*), and the selection bar has **Paste settings** too. **Reset settings…** (**⇧⌘R**) gives the photo back the shared look and stamp, with no crop of its own; its stars, flag and turns stay. A paste or reset over many photos is one step: one **Cmd/Ctrl+Z** brings them all back, and History names it. In Collage mode the buttons are in the picked photo's **Settings** card, and the crop is the photo's crop on the sheet. On Windows and Linux the keys are **Ctrl+Shift** instead of **⇧⌘**; on a Mac they are in the *Edit* menu too.

<!-- chapter: shortcuts -->

## 22. Keyboard shortcuts

| Where | Key | Action |
|-------|-----|--------|
| Gallery | **← → ↑ ↓** | Move the selection |
| Gallery | **Enter**, **Space**, double-click | Open the preview |
| Gallery, preview | **0**–**5** | Stars |
| Gallery, preview | **P** / **X** / **U** | Pick / reject / clear the flag |
| Gallery, preview | **[** / **]** | Turn a quarter left / right |
| Gallery, preview | right-click, **Shift+F10** | The photo's menu (chapter 2) |
| Gallery, preview | **Cmd/Ctrl R** | Show the photo in Finder or Explorer |
| Library | right-click, **Shift+F10** | The folder's menu (chapter 2) |
| Library | **⌥⌘R**, **Ctrl+Alt+R** | Show the folder shown in Finder or Explorer |
| Preview | **← →** | Previous / next photo |
| Preview | **↑** | Put in the print basket, next photo |
| Preview | **↓** | Set aside, next photo |
| Simple mode | **↑** / **↓** | Keep (print basket) / drop (set aside), next photo |
| Simple mode | **0**–**9** | The strip's look of that number (0 is Original, then your own looks, then Fotollection's), v0.14.0 |
| Simple mode | **← →** | Previous / next photo, without deciding |
| Collage mode | **← →**, **↑ ↓** | Choose a photo, a sheet above or below |
| Collage mode | **⌥/Alt ← →** | Move the chosen photo one place |
| Collage mode | **Enter**, **Space**, double-click | Open the sheet's preview |
| Collage mode | **R** | Turn the sheet |
| Collage mode, sheet preview | **⇧R** | Rotate the chosen photo in its half |
| Sheet preview | **← →** / **1**, **2** | Other sheets / choose a photo |
| Sheet preview | **C** / **R** | Crop the chosen photo / turn the sheet |
| Sheet preview | **↑** / **↓** | Put the chosen photo in the print basket / set it aside |
| Sheet preview | **J** / **W** | Show the clipping / white balance of the chosen photo from a grey spot |
| Preview | **R** or **C** | Open the crop editor (chapter 6) |
| Preview, Simple mode | **O** | Lay the print size the other way, upright or flat (chapter 5) |
| Preview | **\\** | Before / After: the photo without its look, and back (§21) |
| Preview | **Y**, **⇧Y**, **⌥/Alt Y** | Before and after side by side, split, top and bottom (§21) |
| Preview | **J** | Show the clipping: blown in red, blocked in blue (chapter 4) |
| Preview | **W** | White balance: then click a grey spot in the photo (chapter 4) |
| Preview | **Z**, a click on the photo | Fit ↔ 1:1 (§7) |
| Preview | **[ ]**, **Cmd/Ctrl [ ]** | Rotate left / right |
| Preview | **⇧ Cmd/Ctrl E** | Export this photo |
| Preview | **E**, **I** | The panel's *Edit* or *Info* tab |
| Preview | **F** | Fill the app window, or back to a window (§4.1) |
| Preview | **Tab** (after a click on the photo) | Hide or show the side panels |
| Preview | **Cmd/Ctrl + / −**, two-finger scroll, trackpad pinch, the zoom buttons | Zoom in / out (§7) |
| Preview | **Cmd/Ctrl 0**, the fit button | Back to fit |
| Preview | drag the photo (not zoomed) | Choose what the print keeps (*Crop to fill*) |
| Preview | **Esc** | Leave the crop editor, then close |
| Anywhere | **⌘,** / **Ctrl+,** | Open Settings (chapter 23) |
| Crop editor | **← →**, **⌥ ← →** | Straighten by one degree, by a tenth |
| Crop editor | **↑ ↓** (with **Shift**, further) | Move the crop up or down |
| Crop editor | **+** / **−** | Zoom in / out |
| Crop editor | **0** | Centre the crop and set the angle back to 0° |
| Crop editor | **Enter** | Done |
| Capture screen | **Space** | Take a photo |
| Capture screen | **Esc** | Close and show the session's tab |
| Select mode | click, **Shift**+click | Tick one photo, tick a range |
| Select mode | **Cmd/Ctrl+A** | Tick every photo shown |
| Select mode | **Enter** | Tick the selected photo |
| Select mode (Pro) | hold **Space** | Quick-preview; **← →** next, **Enter** tick, release to close |
| Select mode | **Esc** | Leave select mode |
| Everywhere | **Cmd/Ctrl+Z**, **Shift+Cmd/Ctrl+Z** or **Cmd/Ctrl+Y** | Undo, redo (chapter 13) |
| Preview, gallery | **Shift+Cmd/Ctrl+C**, **Shift+Cmd/Ctrl+V**, **Alt+Shift+Cmd/Ctrl+V**, **Shift+Cmd/Ctrl+R** | Copy settings, paste them, paste to the ticked photos, reset (chapter 21) |
| Everywhere | **Cmd/Ctrl+1**, **2**, **3** | Simple, Collage, Pro (chapter 1) |
| Everywhere | **Cmd/Ctrl+N**, **Cmd/Ctrl+O**, **Cmd/Ctrl+S**, **Shift+Cmd/Ctrl+S** | New project, open, save, save as (chapter 13) |

A focused field or slider keeps its own arrow keys: click the photo to give them back to browsing.

<!-- chapter: settings -->

## 23. Settings

Every setting of this computer is in one window ([FR-086](PRD.md#fr-086--one-settings-window)): click the gear beside *by @hoangphi01* at the top of the sidebar, press **⌘,** (Mac) or **Ctrl+,** (Windows, Linux), or click the version number at the foot of a panel for *What's new*. The sections are listed on the left, as on an iPad. A project keeps its own print settings (chapter 13); these are this computer's.

- **General:** the language, *Home time* (as on the welcome; when the computer is set to another zone, a hint names it), the theme (chapter 1), *Motion* (*Follow the system*, or *Reduce* to short fades), *New projects* (the print settings a new project starts from, or *Use this project's settings*), *Prints* (*Print a small fotollection.org*: on by default, a quiet line in a corner of the border, the frame or the photo, away from the date; never on photos exported for sharing; [FR-121](PRD.md#fr-121--a-small-fotollectionorg-on-the-print)), and *Photo preview*: in a window, or filling the app window with the Navigator and History (chapter 4); and *Show the welcome again* (above).
- **RAM & cache** ([FR-091](PRD.md#fr-091--instant-previews-standard-previews-on-disk-and-memory-used-well)):
  - **Share of this computer's RAM** for previews: 15, 25 (the default) or 40 %. More keeps more photos ready, so → ← and photos opened again show at once; less leaves room for other apps. *Held now* shows what the previews keep. When the computer runs short of memory, they give it back by themselves.
  - **Cache on disk:** its limit (2, 5, 10 or 20 GB), what it holds (thumbnails, previews, best-shot analyses) and **Clear cache**. Nothing of yours is lost: everything comes back when needed. A larger cache keeps the previews of more folders, about 0.7 MB a photo.
  - **Prepare previews in the background:** after a folder's thumbnails, a preview of every photo is made (*Preparing previews* in the gallery's bar), so any photo opens in about 30 ms instead of 0.3 to 0.5 s, RAW photos too. Off saves disk space; previews are then made when a photo is opened.
  - **For this computer** shows what *Auto* goes by: the processor and its cores, the graphics card (and whether it draws the colour sliders), the memory and the free space on the cache's disk.
  - **Default** puts back 25 %, 5 GB and previews on. **Auto** chooses for this computer: 40 % of memory from 32 GB, 25 % from 12 GB, 15 % below; the largest cache that fits in a tenth of the free disk; previews on unless less than 5 GB is free.
- **Data** ([FR-116](PRD.md#fr-116--data-on-this-computer-in-settings)):
  - **Move to another computer:** **Export settings…** saves your settings, saved looks, LUTs, fonts and camera logos in one `.fotosettings` file (never photos or projects; your saved and recent postcard addresses only if you turn on *Include saved and recent addresses*). On the other computer, **Import settings…** shows what the file holds, then **Merge** (adds what that computer lacks, keeps its interface and defaults) or **Replace** (takes the file's settings whole). Copy your `.fotollection` projects too: they carry their own settings, LUTs and fonts; open each and relink its photo folders.
  - **What Fotollection keeps here:** each store with its size and **Open folder**: settings, saved looks, LUTs, fonts, camera logos, saved and recent addresses, camera sessions, thumbnails and previews, the error log. **Remove unused LUTs** deletes the LUTs nothing uses (a project saved before v0.14.0 may still need them); **Forget recent addresses…** clears the postcard addresses.
  - **Start afresh:** **Reset settings…** puts the settings back to their defaults and keeps your looks, LUTs, fonts, logos and addresses; **Erase data…** deletes those too, as on a new install. Projects and photos are never touched, and the old settings are kept as `settings.json.bak`.
- **Updates:** *Check for updates* (chapter 17).
- **Manual:** this whole guide, offline: pick a chapter at the top, or search it (chapter 1).
- **Report a problem:** the report page and *Copy diagnostics* (chapter 17).
- **What's new:** every version with two lines on what it brought; **Show all** opens its whole entry (added, changed, fixed). The version you run opens unfolded; opening another folds the one open, so one is open at a time.

<!-- shot: settings | The Settings window at RAM & cache: the memory for previews, the cache on disk, Default and Auto -->

<!-- chapter: rollsense -->

## 24. RollSense: sorting a phone's camera roll

A phone's camera roll mixes camera shots with screenshots, photos saved from apps and chats, edited copies, duplicates and Live Photo twins. **RollSense** sorts them on this computer, so you can clear out what you do not want before colour and print ([FR-141](PRD.md#fr-141--sorting-a-phones-camera-roll)). It never changes a photo; it deletes only what you choose, to the Trash.

1. In Pro mode, choose a folder (or **Workspace** for all of them), then **RollSense**, the violet button in the toolbar. The first time, it reads the photos of that folder (what each one shows, and its near-duplicates); the photos read before are not read again. While it reads, the window stays free and the groups fill as the photos are read; the red square on the progress bar stops it, keeps nothing of that pass and goes back to **Photos**. Press **RollSense** in another folder while one is read and it waits its turn: the folders are read one after another, each named on the progress bar; a folder being read shows a turning ring in the folder list instead of its count, a waiting one a clock, and the bar's **n waiting** button lists them, each with its own stop or remove, and **Stop all**. Ticking more folders keeps RollSense, over all the ticked ones; choosing another folder goes back to **Photos**, and **RollSense** sorts it on a press.
2. At the top, **Clean up** lists what a roll's owner most often clears out, each with its count and the space it takes: *Duplicates*, *Screenshots*, *Saved from apps and chats*, and *Memes* (found by the pixels, so check them). Press a row to see its photos alone, then mark them to delete (step 3). In Simple mode, a folder with screenshots or extra copies shows a note whose **Clean up** button opens this. Under it, the right column lists the groups, the calendar (**When**) first, each with how many photos it holds: **Source** (phone camera, screenshots, apps, edited, film scans, saved from apps and chats…), **Subject** (people, cats, dogs, scenery, buildings, vehicles, food, documents, memes; a street with people counts in both people and scenery, and a photo none of them names is under *Other*), **When** (a month's calendar, its days shaded grey by their photos: the arrows go to the months with photos, a press on a day ticks it, the month's name and the year tick them whole; the gallery then shows a ticked day under a header for each of its events with its local times, *08:10–10:40 · Seoul*, and a month or a year under a header for each day), **Trips**, **Visits home** (per year, how many times and how many photos), **Where** (countries and towns), **Duplicates, Live Photos and bursts** (*Duplicates* holds only the extra copies: one copy of each picture, the largest file, is never in it). Tick as many rows as you like: rows of one group add their photos together, rows of different groups narrow to the photos in all of them (*Scenery* and *2021*: the scenery of 2021). A group's red square clears its ticks; **All photos** clears them all. If the star or flag filter of **Photos** is on, RollSense says so at the top of its column, with a button to clear it. **Where** opens with a map of one country, the one open in its list or the one with the most photos: a violet pin marks each place with photos (towns close together share one), and pressing a pin ticks its photos as its row does. A trip has its own actions on **⋯** or a right click (Shift+F10 from the keyboard): **Rename** right in the row, **Split…** opens the trip's page, where you choose between which two days it splits and can merge it with the trip before or after, **Merge with the next trip**, and **Back to the suggested name**. Your trips are kept in the project.
3. Then use the bar under the gallery's toolbar, for the photos the grid shows (or only those you tick: **Select** works in RollSense as in Photos); its buttons wait, greyed, until something is picked (and **Analyse photos** shows there while photos of the folder are not read yet): **Edit in Photos** takes them to **Photos** to colour, print and export, the grid showing only them; **Print basket** gathers them to print; **Set aside** moves them to *Set aside*, ready to come back (**Cmd/Ctrl+Z** takes it back), or **Mark to delete** moves them to *To delete* in the sidebar, out of the gallery (**Cmd/Ctrl+Z** takes it back). While RollSense reads, the progress shows at the top of the gallery, *Checking duplicates* last, with its red square to stop. **Delete** on a photo, in the grid or the preview, marks it too.
4. **To delete** lists every marked photo, with how many there are, the space they free and how many sit on a drive that may have no Trash. Tick the ones to keep and bring them back, or open one with **Enter** and press *Back to the gallery*. Then **Move n photos to the Trash…** moves them all after one confirmation, where you can put them back; the progress bar's red square stops it, and the photos not moved stay marked. On a drive without a Trash, such as a network drive, Fotollection asks once more and wants the count typed before deleting them for good.
5. In **Photos**, the toolbar names what RollSense picked beside its button, for example *Food +1*: the grid, colour, export and print take only those photos, and the export says so; a day, a month or a year picked keeps the grid's headers there too. Press the name to go back to RollSense with its ticks, or its **✕** to show every photo again.
