# iOS / Capacitor wrapper

The same client-side bundle that runs at https://logbook-pdf-converter.vercel.app can ship as a native iOS app via [Capacitor](https://capacitorjs.com/). The wrapper hosts the static export inside a `WKWebView`, with a privacy manifest that mirrors the web app's *no upload, no tracking* guarantee.

## One-time setup (Mac with Xcode 14+)

You only run these steps once per machine. The generated `ios/` directory is **not** committed (gitignored) — every developer / CI generates their own.

### 1. Generate the iOS project

```bash
npm install
npm run build           # produces ./out (the bundle Capacitor wraps)
npx cap add ios         # creates ios/, downloads CocoaPods deps
```

### 2. Apply the privacy + Info.plist additions

Apple requires these for App Store submission since May 2024 (privacy manifest) and forever (export-compliance flag).

```bash
cp ios-templates/PrivacyInfo.xcprivacy ios/App/App/PrivacyInfo.xcprivacy
```

Then merge `ios-templates/Info.plist.additions.xml` into `ios/App/App/Info.plist`. Open both files in a text editor and copy the keys from the additions file into the `<dict>` at the top level of `Info.plist`. The additions cover:

- `ITSAppUsesNonExemptEncryption: false` — export-compliance flag.
- `CFBundleDisplayName: Logbook PDF` — name shown under the icon.
- `UIFileSharingEnabled` + `LSSupportsOpeningDocumentsInPlace` — exported CSV / JSON show up under Files → On My iPhone → Logbook PDF.
- `UIStatusBarStyle: UIStatusBarStyleLightContent` — matches the dark UI.
- Portrait-only on iPhone (forms-heavy app); landscape allowed on iPad.

### 3. App icon

`scripts/generate-icons.mjs` (run automatically at every `prebuild`) produces `public/icons/AppIcon-1024.png`. Drop it into Xcode:

```bash
cp public/icons/AppIcon-1024.png ios/App/App/Assets.xcassets/AppIcon.appiconset/
cp ios-templates/AppIcon.appiconset.Contents.json ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json
```

Xcode 14+ generates every smaller variant from the 1024 master at archive time; you don't need to ship 30 PNGs.

## Day-to-day

```bash
npm run ios:build       # next build → out/, then cap copy ios
npm run ios:open        # opens the workspace in Xcode
```

Then **Product → Run** in Xcode (or ⌘R) to launch on the simulator. **Product → Archive** when you're ready to submit to TestFlight.

## App Store metadata

Keep this consistent with TERMS.md / PRIVACY.md and the website:

- **App name**: Logbook PDF Converter
- **Subtitle**: Convert flight-hour PDFs into logbook CSV
- **Bundle ID**: `com.aerologic.logbookpdfconverter` (from `capacitor.config.ts`)
- **Privacy practices**: no data collected. Privacy manifest covers required-reason API uses.
- **Encryption**: none beyond standard HTTPS used by WKWebView.

## Why so much manual

Capacitor manages `package.json` deps and the WebView host. The `ios/` directory is a full Xcode project: thousands of files and machine-specific paths. It belongs out of the repo. The templates in `ios-templates/` are the curated overrides that we keep version-controlled, and the docs above are the recipe to apply them.

If you're modifying the iOS layer often, consider scripting the merges (we don't because they happen at most once per setup).
