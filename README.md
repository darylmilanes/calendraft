# CalenDraft 2.0

An offline-capable calendar designer. Serve the repository root over HTTPS (GitHub Pages) or run `python -m http.server` on localhost. No build, account or API key required.

## Design a calendar

1. Choose a year, page grouping and paper size in Layout. Monthly produces 12 pages, quarterly uses January, April, July and October as the design pages, and annual uses January. Switching back restores the other pages.
2. Choose Current, Selected or All before applying a template or style. Selected always includes the page on screen. Applying a template resets the main calendar and title frames.
3. In Photo, choose an image or distribute several in selection order starting with the current page. Drag inside the frame to crop. Larger photos are reduced to 3600 pixels on the longest edge.
4. Use Dates for events and weekday labels. Custom labels start with Sunday, separated by commas. Monthly cells show up to two labels and a count of remaining events. Quarterly and annual pages highlight dates only.
5. In Layers, drag a frame or its lower-right handle. Use the controls for precise position, size, rotation, opacity and stacking. Title tokens are `{month}` and `{year}`. Fonts depend on the device.
6. In Export, choose pages and 150 or 300 dpi. PDFs embed JPEG page images. Multiple PNGs download as a ZIP. Use actual size when printing. A4 measures 210 × 297 mm, Letter 8.5 × 11 inches and Folio 8.5 × 13 inches. Bleed extends the background. Marks require an additional 5 mm per edge. Use larger stock for these options. On memory-limited devices, export fewer pages at a time.

The menu manages local projects and JSON backups. Back up before clearing browser storage or switching devices. Allow the first online visit to complete before using offline.

## Philippine dates

The 2027 national list follows [Proclamation 1427](https://pco.gov.ph/news_releases/pbbm-declares-2027-regular-and-special-holidays/), including the EDSA working observance. Other years show common recurring dates only. Add Eid dates, local holidays, moved observances and later declarations manually. No online holiday updates.
