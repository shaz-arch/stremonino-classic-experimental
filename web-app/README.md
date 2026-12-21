# Stremonino Web — stage 3.2 (0.1)

Independent browser-based catalogue prototype, built from scratch in HTML/CSS/ES5-compatible JavaScript. No package manager, runtime framework or Android build. Modern reference reviewed read-only: Theme.kt, Shell.kt, Screens.kt, HomeModel.kt and Posters.kt. Warm black/cream/amber, focused title band, horizontal poster shelves, TV rail, limited image sizes and delayed metadata/backdrop fetch.

## Run
Serve the dist directory with any static HTTP server. No credentials or secrets. Cinemeta public catalog and meta calls are made from the browser; images come from returned HTTPS artwork URLs or MetaHub. Three live rows, 16 items per row maximum; 24 known starter titles in two rows if catalog service fails. Status explicitly distinguishes live, partial and starter modes. Basket is localStorage only, no shared account. No stream calls, player implementation, add-ons, synced account, or private keys. Full search, seasons/episodes, stream selection and authorised playback are next stages.

## Test on TV
Open Browse and use D-pad, OK, and Back (or visible Back button). Navigate past the sixth poster; go Down into additional rows; verify focus, title band, and poster artwork. Open a film and show, add one to Basket and verify return and persisted state. Test films/shows filters and Refresh. Note catalogue source status and any loading delays.

Desktop cloud-browser preview successfully retrieved three live Cinemeta shelves and real artwork, title metadata, directional focus, details and local basket. Actual VIDAA browser networking/CORS, older-browser rendering, remote back keys, memory and sustained use remain unverified. Existing playback lab remains deployed independently. No original Android files changed.

Public URLs:
- Metadata API: https://v3-cinemeta.strem.io/
- Original lab: https://stremonino-vidaa-lab.foxyhamster32.chatgpt.site
