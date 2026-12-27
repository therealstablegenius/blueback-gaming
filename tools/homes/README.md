# Homes for sale on the live Kansas City map

One zip of listings goes in. Kansas City in 3D (`/kc-3d`) shows them on their real lots, and `/homes` lists them address by address. No other game is touched.

```
python tools/homes/ingest_bundle.py market_drop.zip real_estate.db for_sale_3d.geojson --feed homes.json
npx wrangler kv key put feed --path homes.json --binding HOMES --remote --config wrangler.production.jsonc
```

Until a `HOMES` store is bound in `wrangler.production.jsonc` and a feed is in it, `/api/homes` answers with an empty list and the map looks the way it did before.

## Before real MLS listings go up

`--feed` is refused unless `manifest.json` in the zip says who gave permission:

```json
{"generated_at": "2026-12-25T12:00:00Z",
 "display": {"permitted": true, "broker": "The brokerage whose MLS agreement covers this site", "credit": "The credit line that MLS requires"},
 "checksums": {"listings.csv": "sha256..."}}
```

Heartland MLS (Kansas City) licenses its feed through MLS Grid, for a participating broker and the vendor that broker names. Do not commit listings, databases or feeds here. This repository is public and keeps history, so a sold home would never really come down.

## What the importer does

- A drop is the whole market. A home missing from the newest drop is taken down. `--partial` is for a drop of changes only.
- Only homes for sale today are exported: ACTIVE, NEW, FOR SALE, BACK ON MARKET, PRICE CHANGE.
- `listing_office` is an optional column in `listings.csv`. Most MLS rules require the listing brokerage to be shown.
- Postal columns are optional: `unit`, `zip4`, `dpv_status`, `rdi_type`, `postal_match_confidence`. PO boxes and mail drops are skipped. A home with `dpv_status` N or a match under 0.8 is listed but gets no yard sign, so it never lands on the neighbor's lot. Vacancy flags are not read.
- With no `height_m`, the GeoJSON uses floors x 3 m.
- Tour and 3D links must be https and need a `license_type`; without one they stay private.
- The feed holds only homes inside the Kansas City map, one short row each. The database and GeoJSON keep the rest.
- Skipped rows are printed with the reason.

`make_sample.py` writes a pretend drop for tests. Try it: `HOMES_FEED=homes.json CASINO_ASSETS_DIR=dist-casino node local.mjs`, then open `/homes`.

## Records outside the MLS: `records.csv` (optional, in the same zip)

Columns: `layer, book_page, apn, address, postal_code, summary, expires, source_agency, source_ref, doc_date, ocr_confidence, verified_bool`

A record finds its home by parcel number, then by address, then by a book and page that another filing ties to that home. `source_agency` and `doc_date` (YYYY-MM-DD) are required.

- **Shown with a home** once `verified_bool` is true and it has not expired: plat, survey, easement, rail_corridor, road_condition, tif, pilot, tax_abatement, soil, subsidence, historic.
- **Kept in the database only**, checked or not: probate, lien, ucc, utility_shutoff, condemnation, nuisance, code_complaint (about a household), and utility_locate, pipeline (where utilities run).

OCR confidence never publishes anything by itself. Someone has to check the row.

## Federal and city areas: `overlays.geojson` (optional, in the same zip)

Polygons from FEMA flood maps, EPA, USGS or the city, clipped to the metro. Each needs `layer` (one of the shown layers above, or `flood`, `environment`), `summary`, `source_agency` and `source_vintage` (YYYY-MM-DD). The importer checks which area each listing point falls in, so the live map never calls those agencies. A point is not a survey: word the summary as "at the listing point".

The map already uses USGS 3DEP for its hills, and each address shows ground elevation and slope from it.

## Fixing a pin

`python tools/homes/pin.py real_estate.db LISTING_KEY 39.07677 -94.55227 --by "Howard"`, then run the importer again. The fix outlives later drops and goes in `audit_log`. The live site only reads: it has no admin login, no write route and no copy of the database.

## Left out on purpose

Crime and income are not accepted as layers. Shown beside homes for sale they can steer buyers by neighborhood, which is a Fair Housing Act risk for the broker whose feed this is. They belong in a civic view by district or tract, away from listings.

## Listing photos (optional, in the same zip)

```
photos/<listing_key>/1-front.jpg         the front of the house: settles on the real wall, and its wall and roof colors dress the 3D house
photos/<listing_key>/2-living-room.jpg   an indoor picture becomes a room in the 3D tour, named from the file
photos/<listing_key>/3-kitchen.jpg
photos/<listing_key>/4-back-yard.jpg     yards, garages, aerials and floor plans stay in the picture gallery and out of the tour
```

Up to twelve a home. Name them: a picture called only `5.jpg` is taken to be indoors. The first picture is taken to be the front unless its name says it is a room.

`pip install pillow` first. Photos are turned upright, shrunk to 1280 px and saved fresh, which removes GPS and camera data. They go in the feed only when `display` in `manifest.json` also has `"photos_permitted": true`, because photos carry their own copyright, apart from the listing facts.

The importer writes `homes-photos-001.json` and so on next to the feed. Upload those before the feed:

```
npx wrangler kv bulk put homes-photos-001.json --binding HOMES --remote --config wrangler.production.jsonc
```

A photo leaves the store 30 days after its last upload, so load a fresh drop at least monthly. The map fetches only the photos of the few homes nearest the visitor, from this site and nowhere else.

The 3D tour projects each indoor picture onto a room from where the camera stood. From the doorway you see the picture exactly; walk and the room opens up. It is not a measured scan: room sizes are ours, and what a picture doesn't show is plain wall in its own colors.

## Nearby places and the drive to work

`python tools/homes/places.py places.json` once, on a computer with normal internet access, and keep `places.json` next to the database. It saves public schools (NCES), hospitals (HIFLD) and grocery stores (USDA). Add shopping centers or anything missing with `places.csv` in the drop: `kind,name,lat,lng`, where kind is grocery, shopping, school or hospital.

Every home then shows its closest of each, by estimated drive. The drive-to-work calculator needs nothing: visitors type an address, which goes through the map's own address search, and it is kept only on their device. Times are estimates from distance and typical speeds, with no live traffic.

## The worker, around the clock

`.github/workflows/homes-worker.yml` runs `worker.py` every hour from the main branch. It does everything above by itself: fetches the drop, imports it, uploads photos and then the list, refreshes schools, hospitals and groceries monthly, refuses a bad drop, and lets the list expire three days after the last good one. Until it is set up it stands by and does nothing.

Set it up once:

1. Make the store: `npx wrangler kv namespace create HOMES`. Bind it as `HOMES` in `wrangler.production.jsonc`, and save its id as the repository variable `HOMES_KV_ID`.
2. Let the `CLOUDFLARE_API_TOKEN` secret edit Workers KV Storage.
3. Save where the market drop comes from as the secret `MARKET_DROP_URL` (https), and `MARKET_DROP_TOKEN` if it needs a key.

Corrected pins: after `pin.py`, send the `pins.json` it writes: `npx wrangler kv key put private:pins --path pins.json --binding HOMES --remote --config wrangler.production.jsonc`.

## Everything about each home

`listings.csv` can carry any of these, under our name or the MLS standard (RESO) one: type, year built, style, stories, basement, finished areas, heating, cooling, appliances, flooring, roof, walls, foundation, porch, garage, parking, fence, pool, water, sewer, taxes, HOA, first list price, list date, days on market, subdivision, county, school district, accessibility, energy features and the public description. `DETAILS` in `ingest_bundle.py` has the exact names. Whatever is there shows on the sheet and beside the 3D tour; whatever is missing is left out. Columns not on that list, such as owner names, lockbox codes and private remarks, are never read.

## Straight from an MLS export

`listings.csv` may use the MLS standard (RESO) column names: `ListingKey`, `ListPrice`, `UnparsedAddress`, `Latitude` and so on. Pictures can come as links attached to each address instead of files: a `media.csv` (RESO Media), a `Media` column, a `photos` column holding several links, or `photo_1`, `photo_2`. They are fetched once at import, only for homes for sale, and only when `photos_permitted` is true. A listing whose seller opted out of online display (`InternetEntireListingDisplayYN` or `InternetAddressDisplayYN` set to no) is never shown.


## St. Louis market on the continuous Missouri 3D map (reserve)

The same `/kc-3d` scene and `/homes` (also `/mls`) catalog show both markets. Use the city filter, price/beds/search, property detail sheets, source/office attribution, photo galleries, in-world for-sale signs, and picture-based tours. The public listings are informational only; they are not for purchase with game credits and are separate from fictional citizen property. Missing facts are not invented.

The legacy Kansas City key `feed` and its `photo:<id>` keys remain unchanged. St. Louis uses `feed:stl`, `photo:stl:<id>`, and market-scoped private worker state, pins, places and photo inventory. An authorized east-side snapshot is available from `GET /api/homes?market=stl`; photos from `/api/homes/photo/stl/<id>.webp` are only available while referenced by the current permitted snapshot. A missing, revoked or broken STL feed does not erase or suppress the KC feed. Use a full St. Louis snapshot; partial drops are intentionally refused. A dedicated SQLite database is required for each market, and its market is checked before mutating listings.

For a broker-approved St. Louis (e.g. MARIS) data export, the agreement must specifically authorize this public 3D map and how listings, images and any virtual tours are displayed. No credentials or provider contract have been supplied here. No external listing or photo has been fetched. The importer requires the explicit scope and source attribution in the manifest, before accessing remote photos:

```json
{
  "market": "stl",
  "generated_at": "REPLACE_WITH_SOURCE_TIMESTAMP",
  "display": {
    "permitted": true,
    "game_map_permitted": true,
    "broker": "REPLACE_WITH_AUTHORIZED_BROKERAGE",
    "credit": "REPLACE_WITH_REQUIRED_MLS_ATTRIBUTION",
    "photos_permitted": true
  },
  "checksums": {}
}
```

Only set these flags when actually granted. The importer retains existing listing/media rights and seller display opt-out checks, strips photo metadata, excludes properties outside the playable St. Louis market envelope, and rejects missing explicit listing status. Photos can be licensed files or supported authorized RESO Media URLs; if photo rights are absent, permitted property facts can still display. Do not copy listing data or photos into this public Git repository. No artificial/sample fixtures may publish to the St. Louis worker or API. Residential listings with active for-sale status are the initial scope; leases and completed sales are not included.

Keep the export, database, and photos in a separate private St. Louis directory:
```sh
python tools/homes/ingest_bundle.py stl_market_drop.zip private-stl/real_estate.db private-stl/for_sale.geojson --feed private-stl/homes.json --market stl
```
Once production promotion, a valid HOMES KV binding, and display scope are expressly authorized, set the repository secrets `STL_MARKET_DROP_URL`, `STL_MARKET_DROP_TOKEN` (if required) and the variable `STL_MARKET_DISPLAY_APPROVED=true`. Set no credentials in source code or chat. The hourly worker then performs independent market updates, uploading authorized pictures before updating the list. Its original KC force option does not force the STL market. An approved administrator can resolve an intentionally large STL inventory reduction manually after verifying the new snapshot. The worker has not run against any production market during this reserve change.

`node --test test-homes.mjs test-stl-mls.mjs` verifies the original pipeline and new regional import, photo bytes, stale-photo refusal, isolated cache and keys, source credit, market filtering, private metadata protections and authorization tests with clearly labeled temporary sample fixtures only. Live licensed provider access and browser/mobile rendering must still be checked before promotion.

Reserve verification: 20/20 selected real-estate tests passed (14 legacy KC + 6 new STL). Source code syntax and `/mls` redirect also checked. No real MLS feed, production upload, or browser/mobile verification performed.
