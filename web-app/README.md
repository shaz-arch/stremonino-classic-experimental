# Stremonino Web — stage 3.3 (0.2)

Independent browser-based catalogue prototype, built from scratch in HTML/CSS/ES5-compatible JavaScript. No package manager, runtime framework or Android build. Modern reference reviewed read-only: Theme.kt, Shell.kt, Screens.kt, HomeModel.kt and Posters.kt. Warm black/cream/amber, focused title band, horizontal poster shelves, TV rail, limited image sizes and delayed metadata/backdrop fetch.

## Run
Serve the dist directory with any static HTTP server. No credentials or secrets. Cinemeta public catalog and meta calls are made from the browser; images come from returned HTTPS artwork URLs or MetaHub. Three live rows, 16 items per row maximum; 24 known starter titles in two rows if catalog service fails. Status explicitly distinguishes live, partial and starter modes. Basket is localStorage only, no shared account. No stream calls, player implementation, add-ons, synced account, or private keys. Search and seasons/episodes implemented in 0.2; stream selection and authorised playback remain next stages.

## Test on TV
Open Browse and use D-pad, OK, and Back (or visible Back button). Navigate past the sixth poster; go Down into additional rows; verify focus, title band, and poster artwork. Open a film and show, add one to Basket and verify return and persisted state. Test films/shows filters and Refresh. Note catalogue source status and any loading delays.

Desktop cloud-browser preview successfully retrieved three live Cinemeta shelves and real artwork, title metadata, directional focus, details and local basket. Physical VIDAA catalogue validation subsequently passed (see below); long sessions, memory limits and every remote key remain unmeasured. Existing playback lab remains deployed independently. No original Android files changed.

Public URLs:
- Metadata API: https://v3-cinemeta.strem.io/
- Original lab: https://stremonino-vidaa-lab.foxyhamster32.chatgpt.site


## Stage 3.2 physical validation — 21 December 2026

Device: Hisense 50A7100FTUK, firmware P0220, browser previously reported Firefox/Gecko 68 and a 1280×720 viewport. Owner reported all working and smooth on the actual TV. The three photos show live Cinemeta status; a populated Shows shelf with real posters and focused selection; matching backdrop, title and synopsis; a full title details screen; and a local Basket containing two titles with the remove action available. This verifies real catalogue and metadata retrieval, image rendering, basic focus/navigation, title details and local Basket on this model. Subjective responsiveness passed; no quantitative frame/latency or long-duration memory measurements were taken. Persistence across a browser restart was not separately evidenced.

Decision: proceed with Stage 3.3 (live search, season/episode navigation, metadata details), preserving the existing lightweight layout and public no-sign-in test. Do not add credentials to the prototype. Playback and accounts remain separate subsequent stages. The production Android repos, experimental APK and original compatibility lab remain untouched.

Published prototype: https://stremonino-web.foxyhamster32.chatgpt.site


## Stage 3.3 (0.2)

Same public no-sign-in site. Live Cinemeta movie and series search, capped at 24 entries per category per query, with separate film/show results and empty/error states. Search is explicitly submitted; TV keyboard provides A–Z, digits, space, delete, clear and submit. No account keys or search history storage. Search text goes directly to the public metadata API.

Full title metadata supports cast, genres, IMDb rating, release date and director where provided. Series metadata videos grouped by numeric season (0 = specials), sorted by episode, 12 episode cards per page, with selection metadata including synopsis and date when supplied. Missing thumbnails/names have labelled fallbacks. Selected episode identity remains available in memory; no playback or stream requests. Metadata cache capped; duplicate in-flight requests consolidated. Basket storage key unchanged and episode lists are not persisted in Basket. Navigation remembers focused poster per tab during the session; detail Back restores the exact originating tile when retained. CSS attempts to hide browser scrollbars without disabling scrolling.

Desktop preview verified real Cinemeta search for Clarkson (26 matches), Clarkson's Farm title metadata, 41 listed episodes, switching Season 1 to Season 3, selecting S3E1 and returning to the original search tile. Also verified on-screen keyboard entered DUNE. Actual Hisense tests for new search, episodes, memory and scrollbar handling pending. No changes to Modern, Light, Classic, experimental APK or compatibility lab.
