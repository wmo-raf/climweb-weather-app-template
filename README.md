# ClimWeb Weather App: country settings

This repository holds **your country's settings** for the [ClimWeb Weather App](https://github.com/wmo-raf/climweb-weather-app): its name, colours, icons, languages, alert feeds and region. There is no app code here. The app is fetched automatically at the version you choose, and your settings are applied to it.

> **Status:** the GitHub build workflow (`.github/workflows/build.yml`) depends on a shared workflow still being built in the main app repository. The `npm run …` commands below work today.

## Getting started

1. Click **Use this template** → **Create a new repository**, in your organisation. It can be public or private.
2. In your organisation's settings: **Actions → General → Allow GitHub Actions to create and approve pull requests.** This lets you receive template updates as pull requests.
3. Edit the files described below, starting with `country.json` and `languages/english.json`.

## What's in this repository

| File or folder | What it's for | Who edits it |
|---|---|---|
| `country.json` | Your app's settings: name, colours, region, forecast and alerts | You |
| `languages/` | One file per language. `english.json` is required. | You |
| `assets/` | App icon, Android icon and splash logo | You |
| `data/geo/cities.json` | Cities shown when a user's location isn't available (the file named by `region.default_cities`) | You |
| `data/geo/` (other files) | Place search data, generated from GeoNames by `npm run prep` | Generated |
| `package.json` | Commands to check, prepare, run and build | Template |
| `.github/workflows/` | Builds on GitHub, and template updates | Template |

Files marked **Template** are kept up to date automatically. Please don't edit them; anything you need to change belongs in `country.json`.

## Common changes

**App name and identity:** edit `app` in `country.json`. `ios_bundle_id` and `android_package` must be unique to your app, e.g. `tz.go.meteo.weather`, and can't change once the app is published.

**Colours:** set `branding.primary_colour` and `branding.secondary_colour` (e.g. `"#0C447C"`). The app works out lighter, darker and dark-mode shades itself. Colours must be dark enough to read on white; the check tells you if one isn't.

**Icons:** replace the files in `assets/`:
- `icon.png`: 1024 × 1024 pixels, **no transparency**
- `adaptive-icon.png`: 1024 × 1024, transparent background, logo kept within the centre circle
- `splash.png`: your logo, transparent background

**Region:** in `region`, set your `timezone` (e.g. `"Africa/Dar_es_Salaam"`), the `bbox` around your country as `[west, south, east, north]`, and `geonames_country`, your two-letter country code (e.g. `"TZ"`), used to build the place search.

**Default cities:** list exactly five in `data/geo/cities.json`, the file `region.default_cities` points to. Each must be inside your `bbox`:
```json
[
  { "name": "Dodoma", "lat": -6.163, "lon": 35.751 },
  { "name": "Dar es Salaam", "lat": -6.792, "lon": 39.208 },
  { "name": "Mwanza", "lat": -2.516, "lon": 32.9 },
  { "name": "Arusha", "lat": -3.387, "lon": 36.683 },
  { "name": "Mbeya", "lat": -8.9, "lon": 33.45 }
]
```

**Alerts:** in `languages/english.json`, set:
- `cap_feed_url`: your CAP warnings feed in English
- `fallback_cap_feed_url`: a backup feed, for example your WMO feed
- `cap_sender_id`: the sender address in those warnings (the `<sender>` value in a warning). Only warnings from this sender are shown, so check it carefully: a wrong value hides every warning.

The backup feed should use the same sender as the main one. Each language has its own feed settings; a language with an empty `cap_feed_url` uses the default language's feed.

**Adding a language:** copy `languages/english.json` to a new file, e.g. `languages/swahili.json`. Set `code` (e.g. `"sw"`), `name` (`"Swahili"`), `native_name` (`"Kiswahili"`), that language's alert feeds and its `cap_sender_id` (agencies often use a different sender for each language's feed), then translate every value under `translations`. Don't change the keys on the left. If your alerts use another code for the language, such as `swa`, list it in `cap_language_aliases`. The app picks the language up automatically.

**Default language:** `defaults.language` in `country.json` is the `code` of the language a fresh install starts in. People can still change it in the app.

## Checking, previewing and building

| Command | What it does |
|---|---|
| `npm run validate` | Checks `country.json`, languages, default cities and images in this repository. Add `-- --fix` to tidy up the JSON files first |
| `npm run prep` | Downloads place names for `region.geonames_country` from GeoNames into `data/geo/`, then prepares the app in `.climweb/` with your settings, icons, places and languages. Run one part with `-- --only geonames` or `-- --only app` |
| `npm run android` | Does everything: checks your settings, prepares the app and runs it on an Android phone or emulator. Place names are only downloaded the first time |
| `npm run ios` | The same, on the iOS simulator (Mac with Xcode only) |
| `npm run runner -- --only validate,app` | Runs only some of those steps: `validate`, `geonames`, `app`, `run`, `apk`. Add `geonames` to refresh place names |
| `npm run apk` | Does everything up to a signed release APK you can install and share: checks your settings, prepares the app and builds it into `build/`. Needs Java and the Android SDK. The first run generates a signing key in `signing/` (see below) |
| `npm run apk -- --variant debug` | The same, but a debug APK for developers. It needs no key of yours, and it loads the app from a running Expo dev server, so it's no use for sharing with testers |
| `npm run apk -- --out <folder>` | Puts the APK in another folder. Works with either variant |

> [!IMPORTANT]
> **Downloads are cached for 5 hours.** `prep`, `android`, `ios` and `runner` reuse anything they downloaded in the last 5 hours: GeoNames place data, the app's code, and its dependencies. This makes running them again quick, but changes published in that time won't be picked up, for example a fix to the app or new GeoNames data. To download everything again, add `--no-cache`, e.g. `npm run android -- --no-cache`.
>
> The generated iOS and Android projects (including CocoaPods) are also kept between runs. They're rebuilt only when something they depend on changes, such as your app name, icons or the app version. `--no-cache` rebuilds them too.

> [!WARNING]
> **Back up the `signing/` folder.** Phones only accept an update signed with the same key as the app they have, so if you lose this folder, anyone with your APK has to uninstall the app, losing its settings, to get a new version. The folder is ignored by git and is never uploaded, so your copy is the only one. Keep the backup somewhere private: anyone with the key can sign apps as you.

**On GitHub:** go to **Actions → Build → Run workflow**, and choose:
- **`preview-apk`** to build a test APK, which you download from the finished run
- **`store-release`** for app store builds, which needs store credentials set up first (see below)

## Upgrading the app

Change `core_version` in `country.json` to the new version, e.g. `"v1.9.0"`, then run `npm run validate` to check your settings, followed by `npm run prep` to fetch and prepare the new version.

## Template updates

When this template improves, a pull request titled **"Template updates from climweb-weather-app-template"** appears in your repository. Review it and merge it. It never changes your settings, languages, icons or cities.

## Store publishing and credentials

Signing keys, app store accounts and Firebase files are **never** stored in this repository. The key that `npm run apk` generates stays on your computer and is for APKs you share yourself, not for app store builds. Store credentials are set up once in your organisation's EAS project and GitHub secrets (`EXPO_TOKEN`), usually by your IT team together with the ClimWeb team.

### Custom location data

The optional `region.location_data` setting controls the offline gazetteer:

```json
"location_data": {
  "mode": "merge",
  "sources": ["data/geo/custom/locations.csv"]
}
```

- `geonames` (default when omitted): use the country dump only.
- `merge`: append custom places or explicitly correct an existing GeoNames record.
- `replace`: use only custom places; no GeoNames download is required.

Sources are UTF-8 CSV or JSON arrays under `data/geo/custom/`. The provided CSV is an empty template, not a verified national dataset. 
Required fields are `location_id` (unique across sources), `name`, `latitude`, `longitude`. Optional fields include `geoname_id` (existing GeoNames ID for a correction in merge mode), `elevation`, `admin1` to `admin4`, `feature`, `source`, `name_am`, `name_om`, `name_ti`, `name_so`, `name_sw`, and pipe-separated `aliases`. 
JSON can use an aliases array and a `names` object. Corrections require a complete custom record; its values take precedence. Unmatched IDs and repeated correction targets fail preparation. Same-name settlements are preserved separately; review possible duplicates before importing. Search aliases return the canonical place name and coordinates; they do not localize the display name automatically.

Run `npm run validate`, then `npm run prep -- --only geonames` and `npm run prep -- --only app`. The three generated files must stay together; do not edit them separately. To test the custom location pipeline: `npx tsx lib/geo/custom-locations.test.ts`.

## Getting help

Open an issue in the [ClimWeb Weather App repository](https://github.com/wmo-raf/climweb-weather-app/issues).
### GPS location enhancement

Opt in to enhanced GPS resolution independently of manual place search:

```json
"exact_gps_location_forecast": {
  "enabled": true,
  "place_name_distance_km": 1,
  "near_place_distance_km": 5
}
```

Add this optional object under `region` in `country.json`. Omission or `enabled: false` preserves legacy behavior. Coverage uses the existing `region.bbox` (west, south, east, north); it is a rectangular coverage check, not an administrative boundary polygon.

The enhanced core workflow requests foreground permission, obtains actual GPS coordinates, checks coverage, and uses the existing offline gazetteer only for naming. At distances up to 1 km use the place name; over 1 km and up to 5 km use “Near {{place}}”; otherwise use “Current Location”. Actual GPS coordinates must be retained for persistence and forecast requests. Permission or coverage errors must not replace a previously selected location. Manual search and its datasets remain unchanged.

Preparation exports `EXPO_PUBLIC_GPS_LOCATION_ENHANCED`, `EXPO_PUBLIC_GPS_PLACE_NAME_DISTANCE_KM`, and `EXPO_PUBLIC_GPS_NEAR_PLACE_DISTANCE_KM`. Older core builds ignore these variables; the enhanced runtime requires corresponding changes in the core app. No new permission or location lookup is performed by the template itself.

