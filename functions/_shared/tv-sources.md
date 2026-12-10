# Circular TV source catalog

TV searches Prelinger’s public-domain dedications and the commercially reusable releases cataloged by the Open Film Trust. Prelinger queries cover design, animation, advertising and consumption, propaganda, labor, identity, performance, neighborhoods, and ecology. Prelinger items need descriptive evidence of cultural context or visual form in addition to the rights label. Open Film Trust is searched as a release catalog. Preserve item-level licenses, skip multi-part reels and promo files, and check that each selected stream accepts video byte ranges. Archive search responses are cached for 15 minutes and successful availability checks for an hour.

`tv-sources.js` also lists individual releases with independently checked reuse terms. Its Wikimedia links are fixed reviewed media, including the version of *The March* with the restricted speech audio muted. The existing player asks for WebM titles only when it supports the format. Channel source links expose the original record and its credit.

The scheduled GitHub job validates titles and publishes the catalog to the `open-tv-data` branch. The live route reads that catalog at a 15-minute cache interval. A verified snapshot ships with the worker for transient retrieval failures.

The native channel dial avoids recently served works across providers by normalized work identity and prioritizes variety of topics and creators. It can fill with another work on the same topic when that improves the available lineup. It still excludes previously served work and uploads without a reuse grant.

## Expanded collections

- [Eye Filmmuseum](https://www.eyefilm.nl/en/collection/research) supplies early animation, trick films, labor, performance and fiction. The catalog checks the official Open Images feed and uses the institution's public-domain mark or reuse license for the listed MP4 edition.
- The [Netherlands Media Art Institute](https://nimk.openbeelden.nl/media) supplies video-art documentation and interviews. [Celluloid Remix](https://celluloidremix.openbeelden.nl/wedstrijdvoorwaarden) supplies complete competition submissions with metadata and commercial reuse terms.
- The [Netherlands Institute for Sound and Vision](https://www.openbeelden.nl/api.en) supplies newsreels and broadcast history. Commons search locates relevant records on protest, performance, design and migration. The official Open Images record supplies collection membership, the media file and its license.
- [Blender Studio](https://studio.blender.org/films/) contributes full-animation releases listed on Commons. The harvest checks the media edition's license and uses a standard-resolution WebM when available.

The updater publishes `films-v2.json` after minimum coverage checks for all eight collections. The worker restricts external playback to known catalog IDs and the recorded Open Images or Wikimedia storage paths. MP4-only clients receive a mix from the available MP4 collections. A 14-channel lineup draws at most four from Prelinger while there are enough unseen options from other collections. The rest of the pool remains available when a viewer's history exhausts those options.
