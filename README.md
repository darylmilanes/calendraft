# CalenDraft 2.6.3

An offline-capable calendar designer. Serve the repository root over HTTPS (GitHub Pages) or run `python -m http.server` on localhost. No build, account or API key required.

## Design a calendar

1. Choose a year, page grouping and paper size in Layout. Monthly produces 12 pages, quarterly uses January, April, July and October as the design pages, bi-annual uses January and July, and annual uses January. Switching back restores the other pages.
2. Choose Current, Selected or All before applying a template or style. Selected always includes the page on screen. Applying a template resets the main calendar and title frames.
3. In Photo, choose an image or distribute several in selection order starting with the current page. Drag inside the frame to crop. Large images are resized to fit 3900 pixels on the longest edge and 12 megapixels, without upscaling.
4. Use Dates for events and weekday labels. Custom labels start with Sunday, separated by commas. Monthly cells show up to two labels and a count of remaining events. Quarterly and annual pages highlight dates only.
5. In Layers, drag a frame or its lower-right handle. Use the controls for precise position, size, rotation, opacity and stacking. Title tokens are `{month}` and `{year}`. Fonts depend on the device.
6. In Export, choose pages and 150 or 300 dpi. PDFs embed JPEG page images. Multiple PNGs download as a ZIP. Use actual size when printing. A4 measures 210 × 297 mm, Letter 8.5 × 11 inches and Folio 8.5 × 13 inches. Bleed extends the background. Marks require an additional 5 mm per edge. Use larger stock for these options. On memory-limited devices, export fewer pages at a time.

The menu manages local projects and JSON backups. Back up before clearing browser storage or switching devices. Allow the first online visit to complete before using offline.

## Philippine dates

The 2027 national list follows [Proclamation 1427](https://pco.gov.ph/news_releases/pbbm-declares-2027-regular-and-special-holidays/), including the EDSA working observance. Other years show common recurring dates only. Add Eid dates, local holidays, moved observances and later declarations manually. No online holiday updates.

## Version 2.1

Open Layout → Page setup → Orientation for Portrait or Landscape. Page zoom is restricted where the device allows it. Photo zoom still changes the crop. The menu contains projects, backups, help and refresh. The app uses custom controls for choices, dates, colors and confirmations. Device file pickers and download handling remain system-managed.

Deploy the repository root directly to GitHub Pages, serving index.html and sw.js from the same directory. No database migration or Firestore rule changes. The existing IndexedDB project format remains in use. If an older installation is still showing v2.0, reopen it online so the service worker can update. For rollback, restore the previous release together with its matching service worker and assets.

Changed files include index.html, style.css, app.js, controls.js, manifest.webmanifest, sw.js and README.md. Rendering and file writers are unchanged.

## Version 2.2

Use Dates → Saved events → Add event. Choose a date, including the first year of a recurring event. Birthdays and anniversaries default to yearly and use green with static confetti. PTO uses blue, holidays red, celebrations dark yellow and reminders orange. Previously saved Custom entries display as celebrations. Existing repeat choices are retained. Leap-day events occur on February 29. Use the pencil and trash icons to edit and delete.

Tap outside dialogs to dismiss them. Only one section opens at a time. Refresh app saves the project and checks the deployed GitHub Pages site for fresh files. Changes must finish deploying first. Upload the root files together if deploying manually. No Firestore changes or project migration are needed.

Changed files for 2.2 include index.html, app.js, controls.js, style.css, render.js, sw.js and README.md.

## Version 2.3

Use Photo → Choose photo for the system photo picker or Browse Files for a saved copy. iOS controls downloading an iCloud original before handing it to the browser. If it stalls, open the picture in Photos on a reliable connection and wait for the full image, then try again. The app cannot force a cloud download or measure its progress. For an unsupported format, save a JPEG or PNG copy to Files.

CalenDraft prepares images locally, retries temporary read errors twice and checks the result before adding it. Distribute photos processes one file at a time. Failed files leave their assigned pages untouched. Try again or select replacements in the order listed. Large files can still exceed device memory. HEIC fallback imports the primary still image as JPEG. It does not preserve Live Photo motion or HDR metadata. The fallback limit is 50 megapixels. Image quality at print size depends on the source resolution and crop.

Deploy all root files together. Updated index.html, app.js, controls.js, style.css, sw.js and README.md. Added photos.js, heif-worker.js, heif.js and HEIF-LICENSE.txt. No project migration, external photo service or Firestore changes.

### Decoder attribution

heif.js is the unmodified libheif-wasm/libheif-bundle.js from [libheif-js 1.23.7](https://www.npmjs.com/package/libheif-js/v/1.23.7) under LGPL-3.0. See HEIF-LICENSE.txt. The decoder is loaded separately in a worker and can be replaced with an API-compatible build. [Wrapper source and build instructions](https://github.com/catdad-experiments/libheif-js) and [libheif 1.23.7 source](https://github.com/strukturag/libheif/tree/v1.23.7).

## Version 2.4

Choose Layout or Style → Apply design to → All to copy the current design immediately to every page in the current grouping. Each page retains its own photos and crops. Use Undo to restore the prior design. Use the apply button to repeat the copy after making additional edits.

Events include the start and end dates. Selecting the start initially fills both fields for a single day. Existing one-day events still work. Repeat yearly uses the same month and day boundaries, including across New Year.

The expand icon beside the page arrows opens a clean preview. Swipe or use the arrows to browse. The page rotates when the paper and screen orientations differ. Where browser fullscreen is unavailable, the preview fills the app viewport.

Deploy all files at the repository root. Updated index.html, app.js, controls.js, render.js, style.css, sw.js, photos.js, heif-worker.js and README.md. No database migration or Firestore changes.

## Version 2.5

Applying a design shows a short confirmation and hides the completed action. Photo crops stay inside the frame when panning, zooming and rotating. Photo → Overlay offers Regular, Liquid Glass and Frosted Glass. Adjust Tint and Strength to customize them. Existing designs default to Regular. Glass effects are rendered locally in previews and exports.

Deploy the complete root folder together. Updated index.html, app.js, controls.js, render.js, photos.js, heif-worker.js, style.css, sw.js and README.md. No migration or Firestore changes.

## Version 2.6

Use Layout → Page setup → Pages → Bi-annual for January–June and July–December. Select All pages in Export for a two-page PDF. Annual shows the year without page navigation. The version label is at the bottom of the menu.

Style → Custom colors separates month and year, weekday names and dates, Saturday and Sunday names and dates, default text, paper and grid. Event colors override ordinary dates. Keep the {year} token in a custom title to give the year its own color. Individual text elements can still be colored in Layers.

Numeric fields use scrollable in-app lists bounded by each field's minimum and maximum. Deploy all root files together. Updated index.html, style.css, app.js, render.js, controls.js, photos.js, heif-worker.js, sw.js and README.md. No migration or Firestore changes.

## Version 2.6.1

Pinch with two fingers in full-screen preview to zoom from 1× to 5×. Drag to pan when enlarged. Pinch back to 1× to swipe between pages. Tapping and double-tapping do not zoom. Changing pages resets the view.

Dates → Categories & colors sets project-wide defaults, including Philippine holidays. Changing a project color resets that category’s page-specific colors. Use Style → Event colors for page-specific exceptions. Add category saves a named color in this project. Enable Custom color in an event to override the category for that event.

Select a layer in Layers or a photo in Photo, then open Shadow. Raise opacity above zero and adjust color, blur and horizontal or vertical offset. Shadow distances are in millimeters and carry through to exports. Existing projects start with shadows off.

Deploy the root files together. Updated index.html, app.js, controls.js, render.js, style.css, sw.js, photos.js, heif-worker.js and README.md. No database migration or Firestore changes.

## Version 2.6.2

Export → Create file prepares the calendar once. Tap Download, or Share on devices that support sharing the file. Dismissing Share leaves the download available. Browser and system download prompts are controlled by the device.

A temporary rendering or encoding failure gets one retry. If preparation fails, the export panel retains page selection, format and resolution and offers an inline retry. Existing project data is unchanged. Deploy the complete root folder. Updated app.js, files.js, style.css, index.html, controls.js, photos.js, heif-worker.js, sw.js and README.md. No Firestore changes.

## Version 2.6.3

Drag a photo in Photo mode to center it within its frame. Move a layer in Layers mode to center it on the page. Guides turn solid as each axis snaps independently. Release to hide the guides. Guides appear only in the editor.
