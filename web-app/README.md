# Stremonino Web 2.0 — experimental

Serve dist/ over HTTPS. No build or package manager required. The browser
contacts Cinemeta, Stremio and user-configured providers directly. This branch
contains the Web adaptation. Android Modern and Classic remain separate.

## Web 3.0 - the Basket (branch tv-basket)

- The menu is Modern's: Basket, Browse, Index, Search, You. Settings is under You (or Switch profile).
- `queue.js` reads the Basket's hidden account records (`stremiolite:basket`, `next`, `waiting`,
  `following`, `checks`, `pinned`, `front`, `mylists`, `listorder`, `tiers`) by the shared core's rules.
  That file never sends or stores anything. `basket.js` draws it as Modern's stick
  Basket (QueueScreen.kt, BasketHome).
- Stream statuses are the phone's and stick's own checks (six hours); the TV doesn't check by itself.
- `title.js` is Modern's title page (TitleScreen.kt), the side panel and the short message. `changes.js`
  makes each change to the account's records as the core does; `StremoninoAccount.edit` reads those
  records fresh, changes them and saves, one at a time, and sends nothing if a read looks wrong.
- `carry.js` sends what's watched here to the account (on by default): on leaving the player, every two
  minutes, and on opening, with retries. The account's own newer playback is never overwritten.
- Not here yet: following a better stream (the core's stream score isn't ported), scores, new lists,
  shared lists, the profiles inside one Stremio login.
- Left out on purpose: Taste lab, downloads, trailers.
- Next: Browse and Index, then the player and You.
- Must stay ES5, with no flex `gap`. Test: `for t in tests/*.test.js; do node $t; done`

## Web 2.0

- Four local profile slots. Profile 1 keeps the original localStorage names.
  Switching reloads the page, ending unremembered sessions. Profiles have
  separate local data, including remembered sessions, and no PIN protection.
  Anyone on the TV can access them. Disconnect each remembered account on
  shared devices. A Stremio account used on multiple profiles still shares its
  server-side library. The six-option W2 settings code covers quality and
  size limits, subtitle scale, theme, clock and intro jump only.
- Watch next, Liked and Pinned are independent of Basket folder membership.
  Change views with the first button in Basket. Browse also shows Watch next
  and Pinned. Calendar > Waiting films can check the visible page on demand
  against configured add-ons. This counts available HTTPS listings, without
  validating playback. Auto-follow is optional for supported series.
- Play best ranks web-ready sources by reported quality, size limits, group
  preferences and previous provider/quality/bingeGroup when moving episodes.
  Missing quality and size remain eligible. Initial media errors and loading
  timeouts can advance through up to four candidates. Manual sources remain
  available. No transcoding, codec guarantees or Android native libraries.
- Next episode defaults to Off. Ask focuses Next on completion. Auto starts
  a cancellable 10-second timer on provider playback and avoids known future
  dates. Browser autoplay rules may require Play. More offers speed, offset
  for accessible cues, browser-dependent subtitle sizing, a fixed intro jump,
  source switching and local moment bookmarks by video ID. The intro jump
  is manual. Language preferences require labelled tracks.
- Session-only auto sync needs a second confirmation after sign-in. Player
  exit and episode change use the existing guarded library update. Closing
  the browser does not guarantee upload. Manual sync remains available.
  No automatic provider credentials, API keys or external AI service added.
- Modern reference files reviewed read-only include Playback.kt, OwnPlayer.kt,
  HomeModel.kt, QueueScreen.kt and Screens.kt. Browser logic is independently
  implemented. Remaining gaps include full AI Taste Labs, native notifications,
  full catalogue setup transfer, exact Android stream scoring and VIDAA packaging.

Run each tests/*.test.js with Node from this directory. The player integration
test uses mocked media and account responses. Desktop preview checked the
demo Play best flow, speed, CC timing, episode handoff and queue shelves.
Real Stremio writes, VIDAA and live provider playback need device verification.

## Earlier development notes (historical)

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

## Stage 3.3 TV navigation hotfix (0.2.1) — 21 December 2026

Physical Hisense testing confirmed search worked (26 Clarkson matches) and Pride and Prejudice loaded six episodes, but episode cards were below the visible screen and could not be scrolled into view. Replaced the nested details/episode layout with a separate episode screen: compact 4-column, 2-row grid (eight episodes per page), explicit episode paging, up to six visible season buttons with adjacent-season navigation, and a separate episode preview. Opening the episode screen focuses the first card. Back from episode preview restores the selected card; Back from the episode screen restores title details. Directional focus also adjusts the detail panel scroll position when necessary.

Desktop preview of the live six-episode Pride and Prejudice listing confirmed all cards rendered within the viewport, Arrow Down moved from episode 1 to episode 5, selection showed S1E5 metadata, and Back restored episode 5 focus. Physical 1280×720 VIDAA retest remains required, including longer seasons and page/season controls. JavaScript syntax checked. Search, Basket, source APIs, playback lab and all Android repositories/builds unchanged. No credentials or streaming integration added.

## Stage 3.3 physical hotfix validation — 21 December 2026

Owner confirmed on the Hisense 50A7100FTUK that 0.2.1 episode cards are visible and selectable, Next season and Next episodes work. Photos show all six Pride and Prejudice episodes and Dexter: Resurrection Season 2 page 2 (episodes 9–10). Passed physical navigation regression; no pixel-performance measurement.

## Stage 3.4 (0.3): test playback integration

Film details and episode previews now open a separate playback source chooser. Six previously generated synthetic clips hosted in the unchanged public VIDAA lab are offered, plus a direct HTTPS video/HLS URL and optional HTTPS WebVTT subtitles. Clip labels explicitly distinguish tests from actual catalogue media. No providers, add-ons, DRM, credentials, account sync, watch-history writes, media proxy, or third-party playback integration. Direct URL inputs are browser-local, cleared on return and never written to localStorage, report, GitHub or catalogue requests; normal media requests go to the supplied host. URLs with embedded username/password are rejected. External VTT uses browser XHR (requires server CORS when cross-origin), converts valid VTT to temporary blob URLs and revokes on exit. Test captions are shipped locally. No native Android libraries or new runtime dependencies.

Native HTML5 video element; play/pause, +/-10 seconds, restart, fullscreen/theater fallback and remote keys, progress and buffering/error states. Native audioTracks and textTracks APIs detected at runtime; audio defaults when track APIs are absent, and switching is offered only with multiple exposed tracks. Subtitles cycle through available tracks and Off. Playback resources and pending caption requests are cleared on exit; Back restores the source and film/episode focus, without resetting season or page. A source can reject seeks; failure is reported rather than promised.

Desktop preview confirmed live Pride and Prejudice S1E5 -> source picker -> 720p AAC, media decoded at 1280x720 and 90-second duration with clock advancing, pause, a loaded WebVTT track and subtitle toggle, player Back restored chosen source then episode focus. Desktop browser reported a zero-length seekable range for the hosted test clip; seek success is not verified. Final fix added explicit failure feedback. Audio switching, fullscreen, HEVC, AC3/EAC3 and native HLS in the new integrated player require physical VIDAA testing. Previous standalone lab results do not replace this integrated test.

TV procedure: open a film or episode, Playback sources, test 720p MP4 first (15–30 sec), pause/play, +/-10 seconds, restart, CC, fullscreen and back; test MKV dual-audio (two distinct tones), E-AC3 and AC-3 clips, 4K and native HLS, verify episode focus on return. Use only media you are authorised to view. Original Android repositories, experimental APK and separate lab untouched.

## Stage 3.4 physical validation — 21 December 2026

Owner confirmed every v0.3 video and feature passed on the Hisense 50A7100FTUK, including integrated playback, seeking, subtitle and audio controls, fullscreen and navigation. This is a user-reported physical pass; desktop seeking remained limited by the hosted source.

## Stage 4 (0.4): functional source workflow

TV-oriented static web build preserving the v0.3 native player, catalogue, search, Basket and episode grid. Added Settings, direct HTTPS provider manifest configuration (six providers per running tab), concurrent stream/subtitle fetching, resolution-hint filtering and sorting, paged results, external subtitle choice, audio/caption preferences, local per-title/episode watch progress, Continue watching shelf, resume seek, and explicit Next episode (selects sources for the following episode rather than auto-playing it). No Android or lab changes.

Provider contract: a user-authorised, credential-free HTTPS URL ending in /manifest.json; manifest advertises stream and/or subtitles resources, type and optional idPrefixes. Browser GETs `stream/{type}/{encoded-id}.json` and `subtitles/{type}/{encoded-id}.json` below that manifest path. Film IDs use Cinemeta IMDb IDs; series use the selected episode's ID. Responses must contain streams or subtitles arrays respectively. Browser CORS is required for cross-origin JSON and external captions; supported media is direct HTTPS URL, native-compatible codec/container and HLS where device supports it. Rejects torrent-only, external-player-only, explicitly non-web-ready, or custom-header/proxy streams. No media relay, torrent engine, debrid account, private provider token, DRM bypass or credentials handling. Provider URL inputs are not persisted, and providers are session-only. Watch history stores only title and episode metadata, duration and seconds; never stream/manifest/subtitle URLs (poster artwork URL is public metadata). Preferences and maximum 40 progress entries are browser-local; clear progress via Settings. Direct source URLs must be re-entered on resume. External VTT/SRT fetching supports CORS and converts SRT timestamps locally; a chosen external caption is attached alongside embedded tracks.

Built-in synthetic demo series has two chapters and two available sources (90 s AAC MP4 and native HLS). Safe end-to-end test, entirely separate from real catalogue titles; test clips tab additionally retains six codec checks and does not write history. Settings > Open demo series > select MP4, play 15–25 s, Back twice, select Continue watching card, choose source, check resume; Next episode opens Chapter 2 sources. For real films and series, open Playback sources, connect a compatible provider via Source settings, select web-ready stream, use filters and captions. A successful provider request is not a guarantee of playback; exact browser CORS, media serving, subtitles and codec compatibility depend on provider.

Verification: JS syntax checks and a mocked provider adapter test passed (manifest, encoded episode URL, direct-stream filtering, subtitle mapping, local progress/completion, demo, username/password URL rejection). Desktop live preview loaded Settings, demo sources, played 720p clip, created a Continue watching card at 0:12, reopened saved chapter with resume hint, switched to Chapter 2 sources. Exact resume seek did not succeed on desktop (same lab host seek range issue as v0.3); final guard retains saved progress when seek fails until playback reaches the saved position or user explicitly restarts. Actual provider endpoint and physical VIDAA 0.4 tests pending; no provider preconfigured.


## Stage 4 physical validation — 21 December 2026

Owner reported all v0.4 testing clear and working on the Hisense. This is a user-reported acceptance of the tested block, not independent verification of every provider, resume seek or codec combination.

## Stage 5 (0.5): Modern TV visual port

Read-only design reference: Android Modern main at f0f3cc63e807956da4911413e433f76c6a78b445; Theme.kt, Design.kt, Shell.kt, Screens.kt, Posters.kt, TitleScreen.kt, SearchScreen.kt, OwnPlayer.kt, Playback.kt, SetupScreens.kt and QueueScreen.kt. Experimental web adaptation: warm black/cream/amber palette, compact expanding rail without layout reflow, fixed selected-title band, focus-pinned poster rows with year/rating, landscape episode artwork, dedicated title backdrop and action area, source drawer, warm settings and amber player controls. Self-hosted Latin-subset Inter and Space Grotesk WOFF fonts include their OFL licenses; system mono fallback rather than the Android JetBrains Mono. Retains the tested paged episode grid instead of Android scrolling. This is a browser adaptation, not a pixel-exact Android copy. No new trailers, account sync, Taste Labs or additional provider features in this visual block.

Catalogue and media contracts, storage keys, authorised provider handling, native playback engine, subtitles and progress logic are preserved. No credentials added, no original Android repo changes, no experimental APK changes. Media adapter unchanged. Remote focus and scroll layout changed to match the Modern shell.

Desktop browser preview: live catalogue and artwork, directional focus from Films to Shows, title details, six episode thumbnails, Down from episode 1 to episode 5, source drawer, synthetic 720p MP4 playing at 1280×720 with a 90-second duration, one caption track and pause. Desktop test-source seek again did not land at target; native playback/seek code unchanged. Physical TV v0.5 retest required, especially rail expansion, catalogue scrolling, episode paging, keyboard and playback controls. Refresh the same public test URL and check WEB 0.5.


## Stage 5 physical validation

Owner confirmed Modern-style v0.5 looks good and requested expedited functional prototype over further visual mapping.

## Stage 6 (0.6): Stremio account + installed stream add-ons

Settings > Stremio account > sign in with Stremio email/password. Direct browser HTTPS POST to the Stremio API (login, then addonCollectionGet). Account key held only in JS memory; password input cleared on submission, no account/token/password persisted, logged, relayed or sent to add-ons. No OAuth/social login yet. Account add-ons read only: no library, account or add-on changes, local disconnect clears session and account providers; refresh clears the session on a full page reload. Up to 30 compatible imported stream/subtitle manifests, plus six manual providers; account manifests can embed provider-specific configuration in their HTTPS path, kept in memory and requested only at their configured origin. No displayed manifest URL, no referrer, no proxy. Catalog-only add-ons counted but catalogue remains Cinemeta. User must authorize media and add-on use.

Available streams automatically resolves installed providers for movie IMDb IDs and episode IDs; counts returned, web-ready and unsupported results and distinguishes unmatched IDs from network/CORS failures. Native direct HTTPS playback, subtitles and local watch progress retained. Torrent, external-only, HTTP, custom-header and explicitly non-web-ready streams are not played. Provider-specific ID mapping, custom header support, credential persistence, next-gen catalogue/row mapping, social login and server-side integration deferred. Some provider URLs may not support direct browser requests, and /manifest.json with query strings is not supported. No original Android changes.

Verification: node tests/account-media.test.js uses synthetic credentials/endpoints and tests login, addonCollectionGet, catalogue-only/unsupported descriptors, movie and episode lookup, subtitles, filtering, separation of Stremio auth key from provider requests, zero credential storage, and clearing imported providers on disconnect. Actual account login/installed provider responses and native media require owner test; not claimed verified. API contract based on Stremio's published stremio-api-client README (https://github.com/Stremio/stremio-api-client) and existing app's account/stream architecture.


## Stage 7 (0.7): QR account link

Settings > Stremio account > Sign in with QR code. Direct HTTPS GET to link.stremio.com/api/v2/create?type=Create; display returned Stremio-only HTTPS approval URL as a locally rendered QR (vendored MIT QR encoder, license included), and poll read?type=Read&code=… every three seconds. On approval, reuse the in-memory Stremio session key and read installed add-ons as before. No relay, third-party QR generator, saved credentials, or account changes. Polling is sequential, capped locally at 4.5 minutes, and cancelled if the user cancels or leaves Settings. On expiration/request failure, generate another code or use email/password. The code is transient; do not share a screenshot containing it. Direct browser CORS and Stremio service availability are required. Pairing endpoints are based on documented community use (https://github.com/NuvioMedia/NuvioMobile/issues/2596), not a published stability guarantee. Phone authentication is handled by Stremio. Existing provider and playback logic unchanged.

Verification: node tests/account-media.test.js and node tests/qr-account.test.js pass; simulated QR generation, pending polling, approval, add-on import, cancellation, unsafe-link rejection, and existing password flow. Actual phone approval and VIDAA browser compatibility remain to test.

## Web 0.8 — Modern catalogue and account library block

The confirmed 0.7 QR sign-in/direct playback baseline is retained. Version 0.8 adds
session-only installed catalogue manifests, bounded Browse/Films/Shows shelves,
a paged Index, catalogue genre and skip controls where advertised, add-on search,
provider-aware title metadata, read-only Stremio library and continue watching,
watched indicators for films/local episodes, and provider filtering/Play first on
the existing source drawer. Cinemeta remains the fallback.

Account library uses the same datastoreGet read contract as Modern. No datastorePut
or account writes are performed. Millisecond offsets become seconds; the next
episode sentinel is not treated as a seek. Local playback progress is merged
in memory by latest update, and imported data/credentials do not enter local
storage. Account manifests may fail browser CORS; only HTTPS/direct web-ready
streams are supported. Full episode watched bitfield, write-back, persistent
account sessions, custom folders/layouts and advanced Modern features are not
ported. Limit catalogue requests/visible rows to suit the older TV browser.
Original Android Modern and Classic repositories remain unchanged.

Tests: node tests/account-media.test.js; node tests/qr-account.test.js;
node tests/catalogue.test.js. Real account catalogues/library require on-TV testing.

## Web 0.9 — Modern layout, explicit watch-state updates and trusted-TV sign-in

Stremonino Web now groups Index rows by shared folder prefix (including nested paths)
or a Modern-style topic. Use Layout next to an Index row to rename, move to a custom
folder, pin, hide or reorder; Show hidden restores hidden rows. These preferences
are stored only on this browser, not sent to Stremio. Browse remains capped to
five selected account shelves plus public fallback for memory-constrained TVs.

The watched bitfield is read using an ES5 bounded zlib inflater with checksum
validation. Explicit title/episode actions add or remove a library item, mark or
unmark account watched, and sync local progress. Each requires a second confirmation,
fetches the single latest record and preserves other fields and existing watched
bits. Unknown anchors or incomplete episode lists refuse the operation, and newer
account playback blocks a stale local progress upload. No automatic background
account writes. Cross-device simultaneous updates have no server revision/atomic
compare-and-set; a small read/write race remains, so avoid editing the same item
simultaneously on two devices. Local and account watched marks can differ until
explicitly synchronised. Resume episode and source sorting and configurable seek
steps (10/30/60 seconds) added; existing player/QR paths remain intact.

Remember TV is off by default; after signing in, a second explicit confirmation
stores only the Stremio session key in browser localStorage for up to seven days
(expiry enforced when opening the app, not remote token revocation). Disconnect
removes it. Anyone with access to this device/browser may use the remembered session;
do not enable on shared devices. No password or provider URLs saved.

Tests: account-media, qr-account, catalogue, watchstate, account-write. The last
two cover compressed watched data with Node zlib interoperability, retained records,
stale progress refusal, mocked read-before-write, layout and opt-in storage. No
real account writes were performed during development. Actual device/account
compatibility needs testing; the original Android projects remain read-only.

## Web 1.0 — Basket and You

The Modern-inspired Basket is now first in the rail and optionally the startup
screen (default still Browse). Basket supports up to 300 saved titles and 20 local
lists, including rename, move, delete-list-without-deleting-titles, sort, and pages.
Continue Watching is also accessible from Basket. You shows actual local viewing
activity, explicit personal 1–10 ratings, genre affinity from high vs low scores,
library count and a lightweight For you list from already-loaded catalogues.
No Gemini/TMDB credentials or third-party inference; recommendations are local
and are not the full Android Taste Labs algorithm. Ratings, lists and startup
preferences are only on this browser. Existing Basket contents are retained.
Local history stores up to 200 recent video records and creates a next-episode
marker on completion, keeping individual watched records. No automatic account
writes; explicit 0.9 account actions and trusted-TV login retained. Original
Android repositories are read-only.

Tests: existing five plus tests/personal.test.js (lists, rating model, storage
privacy, next episode, history). Actual VIDAA remote/account testing still needed.

## Web 1.1 — release calendar and local taste modes

Modern's Following and Calendar concepts now have a separate Web Calendar rail
entry. Follow/unfollow up to 24 IMDb series from Title details; the local calendar
fetches actual Cinemeta metadata, with at most three simultaneous requests.
New episodes covers the previous 14 days including today; Coming soon covers
the next 60 days. Select a dated episode to open its existing episode panel.
Waiting films lists release dates for up to 24 IMDb films explicitly moved to
the built-in Waiting Basket list; missing dates remain unknown. Metadata dates
are not proof that a stream exists. No background polling, notification, automatic
follow, availability probe, account write, or external recommendation service.
The following list is local and stores only public IDs/title names.

You > For you now offers Something new, Repeat (ratings >=8), and Big night
(film matches with a modest public-rating boost), film/show and optional eight-year
filters. New scoring contrasts high and low personal ratings, with genre overlap,
animation separation and cast/director matches when present. Old ratings migrate
without losing scores, but need re-saving on full detail to gain cast/director
fields. Uses at most 160 already-loaded titles, not full TMDB/Gemini Taste Labs.
No new secrets, dependencies, account changes or player changes.

Seven test scripts pass, including new calendar-taste test for dates, bounds,
duplicates, unknown dates, following persistence and taste modes. Desktop preview
confirmed following Dexter: Resurrection, live metadata for two upcoming episodes,
opening the correct S2E10 preview, and For you controls; physical VIDAA test pending.
Original Android repositories unchanged.

## Web 3.3: Browse, Index and Search

- `rows.js` files every row by the shared core's rules (`Folders`, `Layout`, `BrowsePicks`), using the arrangement and hidden rows in the account's settings record. It is read only: rows are arranged on the phone or stick. `picks.js` is made from the shared catalogue by `tools/picks.py`; run it again when `stremonino-catalogue.json` changes.
- `browse.js` draws Browse, the Index and Search. Rows are built only while they're near the remote. `kit.js` holds the pieces it shares with the Basket.
- `tests/rows.fixture.json` holds answers produced by the shared Kotlin core, which the TV must match.
- Left out: rows made by the Taste lab (For you, Your groups, Your profile), Ask AI, and arranging rows from the TV.

## Web 4.0: the player, streams and You

- `player.js`: finding streams, the list to choose from, and the player, with the remote working as in Modern's own player. `skips.js` asks TheIntroDB and IntroDB where intros and credits are (only the title's public id is sent). Moments are kept in the account's `stremiolite:moments` record.
- `you.js`: Modern's two panes. "Follow shows I start" and "Show watched films" change those two switches in the shared settings record and nothing else in it. `ask.js` is the keyboard for typing with a remote.
- "Stay signed in" keeps the session key in this browser for 7 days, starting again each time the app opens.
