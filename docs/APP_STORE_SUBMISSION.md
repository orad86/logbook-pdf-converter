# App Store submission runbook

End-to-end steps to take this repo from a clean clone to a build submitted to App Review. Everything that can be automated is in `scripts/`; the Xcode-side steps are listed in the exact order the Mac UI presents them.

> **Prerequisites on the Mac**
> - macOS 14+ with Xcode 15+ installed (`xcodebuild -version` to confirm).
> - An [Apple Developer Program](https://developer.apple.com/programs/) membership (paid; required to upload builds).
> - The Apple ID associated with the developer membership signed in to Xcode (Preferences → Accounts).
> - The bundle ID `com.aerologic.logbookpdfconverter` registered in your developer portal as an iOS App ID.

## 0. One-time iOS project setup

Run once, ever, on the Mac that owns the iOS project:

```bash
git clone https://github.com/orad86/logbook-pdf-converter.git
cd logbook-pdf-converter
npm ci
npm run icons              # renders public/icon.svg into every PNG size
npx cap add ios            # creates ios/ workspace (Capacitor-managed)
```

After `cap add ios`, the `ios/` directory is committed locally **but `.gitignore`'d** — Capacitor-managed iOS projects are reproducible from `capacitor.config.ts`, so the repo intentionally doesn't carry them.

## 1. Prepare each release

Every time you cut a version to ship:

```bash
# 1. Bump version in package.json (semver patch for fixes, minor for features).
#    The prebuild scripts pick this up automatically.

# 2. Run the preparation script.
npm run ios:prepare
```

`ios:prepare` (in [`scripts/ios-prepare.mjs`](../scripts/ios-prepare.mjs)) does:
1. `next build` → static export to `out/`.
2. `npx cap copy ios` → syncs `out/` into the iOS bundle.
3. Copies `ios-templates/PrivacyInfo.xcprivacy` into the bundle.
4. Merges the keys in `ios-templates/Info.plist.additions.xml` into `ios/App/App/Info.plist` via `plutil`. Idempotent — re-running doesn't duplicate.
5. Copies `public/icons/AppIcon-1024.png` into the Xcode asset catalogue.

Then verify with:

```bash
npm run check:submission
```

`check:submission` ([`scripts/check-submission-readiness.mjs`](../scripts/check-submission-readiness.mjs)) asserts every Apple-required item is in place. It exits non-zero with concrete fix steps if anything is missing. **Don't open Xcode until this passes.**

## 2. Xcode steps (in order)

```bash
open ios/App/App.xcworkspace
```

1. Select the **App** project in the left pane → **App** target → **Signing & Capabilities**.
   - **Team:** pick your Developer Program team.
   - **Bundle Identifier:** verify `com.aerologic.logbookpdfconverter` (must match the developer-portal App ID).
2. **General** tab:
   - **Version:** matches `package.json` (e.g. `0.3.0`). This becomes `CFBundleShortVersionString` and is what shows in the App Store.
   - **Build:** integer that strictly increases with every upload to Store Connect (e.g. `1`, `2`, `3`…). Apple rejects re-uploads with a duplicate `CFBundleVersion`.
3. **Set the scheme to Generic iOS Device** (top toolbar, next to ▶︎).
4. **Product → Archive**. The build runs once; the Organizer window opens on success.
5. In Organizer: pick the new archive → **Distribute App** → **App Store Connect** → **Upload**.
6. Sign with the automatically-selected distribution certificate. Xcode uploads to App Store Connect.

## 3. App Store Connect (browser)

1. Visit https://appstoreconnect.apple.com → **My Apps**.
2. If first submission: **+ → New App**. Fill in the form using the values in [`APP_STORE_LISTING.md`](APP_STORE_LISTING.md):
   - Platforms: iOS, iPadOS.
   - Name: `Logbook PDF Converter`.
   - Primary language: English (U.S.).
   - Bundle ID: select the registered one.
   - SKU: `LOGBOOK-PDF-CONVERTER-1`.
3. Open the new app's listing. Fill in for the version you just uploaded:
   - Subtitle, Promotional text, Keywords, Description, What's new (paste from `APP_STORE_LISTING.md`).
   - Marketing / Support / Privacy Policy URLs.
   - Copyright.
   - Primary Category: Productivity. Secondary: Utilities.
4. **App Privacy** → answer every section per `APP_STORE_LISTING.md` (all `None`). Connect the surveys to the build.
5. **Age Rating** questionnaire — every answer is `None / No` per `APP_STORE_LISTING.md`. Result: 4+.
6. **App Review Information** — paste the demo content + reviewer notes from `APP_STORE_LISTING.md`.
7. **Build** — choose the build that finished processing (Apple takes ~10 minutes to process the IPA after upload).
8. **Screenshots** — capture per the 5-frame script in `APP_STORE_LISTING.md`. Upload one set per required device class.
9. **Save** → **Add for Review** → **Submit for Review**.

Apple review typically takes 24–48 h for a first submission, less for subsequent updates.

## 4. After approval

- The app moves to "Pending Developer Release" if you chose manual release, otherwise it auto-releases.
- Pull the listing's deep-link from Store Connect (`apps.apple.com/.../id<number>`) into the repo's `README.md` and the marketing page when ready.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `ios/` not found | Run `npx cap add ios` on a Mac. |
| `plutil` not found | `xcode-select --install`. |
| `check:submission` says an icon is missing | `npm run icons` to regenerate from `public/icon.svg`. |
| Apple rejects with "missing privacy manifest" | Verify `ios/App/App/PrivacyInfo.xcprivacy` exists; re-run `npm run ios:prepare`. |
| Apple rejects with "ITSAppUsesNonExemptEncryption required" | `npm run ios:prepare` upserts this key; if the rejection persists, check `Info.plist` directly with `plutil -p ios/App/App/Info.plist`. |
| Xcode build fails on `pdfjs-dist` | The static export bakes pdfjs into `out/`; clear `out/` and re-run `npm run ios:prepare`. |
| Build number rejected as duplicate | Increment **Build** (not Version) in Xcode General tab. |

## Files of record

- [`capacitor.config.ts`](../capacitor.config.ts) — appId, appName, splash settings.
- [`next.config.mjs`](../next.config.mjs) — `output: 'export'`, `images.unoptimized`.
- [`ios-templates/`](../ios-templates/) — privacy manifest, plist additions, AppIcon set.
- [`docs/APP_STORE_LISTING.md`](APP_STORE_LISTING.md) — every Store Connect text field.
- [`docs/IOS.md`](IOS.md) — original Capacitor scaffolding notes (mostly subsumed by this doc).
- [`scripts/ios-prepare.mjs`](../scripts/ios-prepare.mjs), [`scripts/check-submission-readiness.mjs`](../scripts/check-submission-readiness.mjs).
