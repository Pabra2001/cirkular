# Archive catalog

The production Archive route draws from a reviewed seed and rotating, cached slices of Chicago Open Access artist series, Met Open Access series, and the Smithsonian African American History and Culture CC0 image collection. Chicago and Met series are configured in `functions/_shared/archive-catalog.js`. The Met and Smithsonian slices change by UTC day and refresh on demand with a four-hour edge cache. The scheduled GitHub workflow publishes the Chicago selection to the archive-catalog-data branch. The feed reads that snapshot and uses Chicago’s CORS-enabled IIIF images. A failed refresh retains the previous snapshot. When a provider fails, the seed and other provider results remain available. Source license fields apply to the media. Metadata-only records and overtly textual Smithsonian object types are excluded.

The 207-image seed carries approved works from the Archive preview. The Library of Congress WPA and FSA selections are pinned. Poster House records remain reference material where image reuse is unresolved. Chéret's shown impression comes from Cleveland Open Access.

The TV source slate remains pending platform streaming rights from NFB, LUX, Electronic Arts Intermix, and Women Make Movies. The Library of Congress preview films are outside this release.
