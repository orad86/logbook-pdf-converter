# App Store Connect listing — copy & metadata

Every text field App Store Connect asks for is drafted below. Each entry is annotated with its character limit and the current character count. Paste verbatim into Store Connect at submission time, then submit for review.

> **Bundle ID:** `com.aerologic.logbookpdfconverter`
> **Primary platform:** iOS (iPhone + iPad)
> **Version submitted:** matches `package.json` `version` at the time of the archive — currently the 1.0 candidate is `0.3.0` (set on the iOS-submission PR).

---

## 1. App information (one-time)

| Field | Value |
| --- | --- |
| **App name** *(30)* | `Logbook PDF Converter` (21/30) |
| **Bundle ID** | `com.aerologic.logbookpdfconverter` |
| **Primary language** | English (U.S.) |
| **Primary category** | Productivity |
| **Secondary category** | Utilities |
| **Content rights** | Does not contain, show, or access third-party content. |

## 2. Pricing & availability

| Field | Value |
| --- | --- |
| **Price tier** | Free |
| **Availability** | All territories |

## 3. Per-version listing

### Promotional text *(170 chars, editable any time)*

```
Convert your airline-issued PDF flight-hour reports into clean CSV files for LogTen, ForeFlight, Safelog, and any logbook app. Private — files never leave your device.
```
(166 / 170)

### Subtitle *(30 chars)*

```
Pilot logbook to CSV
```
(20 / 30)

### Keywords *(100 chars, comma-separated, no spaces around commas)*

```
pilot,logbook,flight hours,CSV,LogTen,ForeFlight,Safelog,aviation,PDF,converter,EASA,FAA,airline
```
(95 / 100)

### Description *(4000 chars)*

```
Logbook PDF Converter turns your airline-issued flight-hour PDFs into clean CSV (or JSON) files that drop straight into the logbook app you already use.

WHY THIS EXISTS

Most operators send pilots a monthly PDF report of their flights. Almost no logbook app can import that PDF directly. Pilots end up retyping every leg by hand — date, route, times, aircraft, function — every month, for an entire career. This app deletes that work.

HOW IT WORKS

Drop your PDF. The app reads the rows, picks out date, departure, arrival, out / in times, total time, aircraft type, registration, function, and PIC, and renders them in a preview table. Pick the rows you want to export, choose the logbook profile, hit Download. That's it.

The parser is source-agnostic. It doesn't match on operator names or magic header strings — it matches on the structural shape of a flight row (one date, two airport codes, two clock times, a duration). That means it works across operators, and works on the next operator without a code change.

SUPPORTED LOGBOOK PROFILES

- LogTen Pro (the LogTen-accepted CSV schema, byte-for-byte)
- ForeFlight Logbook
- MccPilotLog
- AAFelog
- Safelog
- Generic CSV (anything that imports CSV)
- JSON (the canonical FlightLeg array, for power users)

CUSTOMISE ANYTHING

Rename headers, hide columns, reorder columns, switch date format (ISO / US / EU), switch time format (HH:mm / decimal hours), switch delimiter (comma / semicolon / tab). Save your mapping per profile; export the mapping as JSON to share between devices.

PRIVACY

Your PDFs never leave your device. Not "we promise we won't look", but "there is no server, there is nowhere for them to go". The app is 100% on-device:

- No account, no sign-in
- No analytics, no telemetry, no crash reporting
- No outbound network requests for your data
- The privacy nutrition label is empty because there is nothing to collect

This is enforced in the test suite — every release runs an automated check that asserts no request leaves your device.

OFFLINE READY

Once installed, the app works without a network connection. Convert PDFs at FL370.

OPEN SOURCE

The full source is on GitHub. The parser, the export profiles, and the privacy claim are all reviewable. The project is MIT-licensed.

ACCESSIBILITY

Designed for WCAG 2.1 Level AA: full keyboard navigation, screen-reader labels on every interactive element, focus trapping in dialogs, no colour-only state cues. axe-core runs against every release in CI.

VERIFY BEFORE IMPORTING

The parser handles the layouts tested by the maintainer, but real-world operator PDFs vary. Always verify the converted output against your source PDF — row for row — before importing it into your logbook of record. Mistakes in flight-time accounting can affect currency, regulatory reporting, and recency calculations; they are yours to catch.

SUPPORT

Email orad@aero-logic.org or file an issue at github.com/orad86/logbook-pdf-converter. Redact pilot / crew names before sharing a sample PDF.
```
(2780 / 4000)

### What's new in this version *(4000 chars)*

For the 1.0 release:

```
First public release.

- Drop any operator-issued flight-hour PDF and convert it to CSV for LogTen Pro, ForeFlight, MccPilotLog, AAFelog, Safelog, or generic CSV. JSON export included.
- Customise columns: rename, reorder, hide, change date / time format, change delimiter. Per-profile, persisted on-device.
- Source-agnostic parser — works across operators without per-format code.
- Fully on-device. No account, no analytics, no outbound network requests. Empty privacy nutrition label, enforced by automated tests every release.
- Offline-ready. Convert PDFs in the air.
- Accessible by design — full keyboard navigation, screen-reader labels, WCAG 2.1 AA.
```
(666 / 4000)

### Marketing URL

```
https://logbook.aero-logic.org
```

### Support URL

```
https://logbook.aero-logic.org/support
```
(Resolves to [`src/app/support/page.tsx`](../src/app/support/page.tsx) — covered by a unit test so it stays live.)

### Privacy policy URL

```
https://logbook.aero-logic.org/privacy
```
*(Note: the current site surfaces privacy via the in-app modal sourced from [`PRIVACY.md`](../PRIVACY.md). If the listing requires a dedicated `/privacy` route, add it in a follow-up PR mirroring the support page pattern. For initial submission the host can also serve `PRIVACY.md` rendered as HTML at this path.)*

### Copyright

```
© 2026 Aero Logic
```

---

## 4. App Privacy (nutrition label)

Apple's "Data Used to Track You", "Data Linked to You", and "Data Not Linked to You" sections must all be answered. For this app **every section is `None`**.

| Section | Answer | Justification |
| --- | --- | --- |
| Data Used to Track You | **None** | No third-party SDKs, no advertising IDs, no cross-app tracking. |
| Data Linked to You | **None** | No account system. No user identifier exists in the app. |
| Data Not Linked to You | **None** | All persistence is on-device (`localStorage` for UI preferences, in-memory ring buffer for diagnostics). Apple's policy: on-device-only data does not require declaration. |

**Machine-readable evidence:** the e2e test `tests/e2e/privacy-no-network.spec.ts` intercepts every request and fails the build if anything leaves the origin (data: / blob: / HMR-ws excepted). The architecture is `output: 'export'` static + Capacitor WebView — there is no server route.

---

## 5. Age rating questionnaire

Answer **None / No** to every category. Result: **4+**.

| Category | Answer |
| --- | --- |
| Cartoon or fantasy violence | None |
| Realistic violence | None |
| Sexual content or nudity | None |
| Profanity or crude humor | None |
| Alcohol, tobacco, or drug use or references | None |
| Mature / suggestive themes | None |
| Horror / fear themes | None |
| Simulated gambling | None |
| Medical / treatment information | None |
| Unrestricted web access | No |
| Gambling and contests | No |
| Made for Kids? | No (general audience tool) |

---

## 6. Export compliance

| Question | Answer |
| --- | --- |
| Does your app use encryption? | Yes |
| Does your app qualify for any exemptions? | **Yes — uses only standard encryption (HTTPS / TLS) as provided by iOS.** |
| Result | `ITSAppUsesNonExemptEncryption = false` (already declared in `ios-templates/Info.plist.additions.xml`). No annual self-classification report required. |

---

## 7. App Review Information

| Field | Value |
| --- | --- |
| **Sign-in required?** | No |
| **Demo account** | Not applicable |
| **Contact email** | `orad@aero-logic.org` |
| **Contact phone** | *(your number; not in the repo — fill at submission)* |
| **Notes to reviewer** | See the block below |

### Notes to reviewer (copy verbatim)

```
This app is a fully on-device PDF → CSV converter for pilot flight logbooks. There is no account, no sign-in, no server-side component. The entire pipeline runs in the WebView.

To test:
1. Open the app.
2. Acknowledge the one-time disclaimer (legal-reading dialog).
3. Tap the dropzone to pick a PDF.
4. A sample PDF is bundled with the app's repo at:
   tests/e2e/fixtures/mini.pdf
   Reviewers can use any structurally-similar pilot logbook PDF (date + 2 airports + 2 times + duration on each leg row).
5. The preview table appears. Tap "Download CSV" to save the result.

Privacy: an automated CI test (tests/e2e/privacy-no-network.spec.ts) asserts the app makes zero outbound requests beyond loading its own static assets. The nutrition label declares no data collection accordingly.

Accessibility: axe-core runs in CI against every release; no critical or serious WCAG 2.1 A/AA violations.

Open source: https://github.com/orad86/logbook-pdf-converter
```

---

## 8. Screenshots checklist

Apple requires screenshots per device class. Required sets:

| Device class | Resolution | Quantity | Required? |
| --- | --- | --- | --- |
| **6.7" iPhone** (e.g. iPhone 15 Pro Max) | 1290 × 2796 | 3–10 | Yes |
| **6.5" iPhone** (fallback if no 6.7) | 1242 × 2688 | 3–10 | Yes if no 6.7 |
| **13" iPad Pro** | 2064 × 2752 | 2–10 | Yes for iPad app |

### Generating them

```bash
npm run screenshots
```

Builds the static bundle, then renders it in Playwright's WebKit at both
required sizes and drives it through the five frames below. Output lands in
`design/screenshots/<device>/` — **gitignored**, so regenerate before every
submission rather than reusing an old set. (The set that shipped before v0.3.4
sat in the repo through an entire redesign and no longer resembled the app.)

Content comes from `design/sample-logbook.pdf`, generated by
`scripts/generate-sample-pdf.mjs` — synthetic crew, registrations and routes.
The script regenerates it if missing. **Never shoot with a real pilot's PDF.**

WebKit is the same engine family as the WKWebView the iOS app runs in, so the
captures match device rendering. The simulator is still the right tool for
checking the *native* shell — status bar, safe areas, splash — see
`docs/IOS.md`; it is not used for these frames because every one past the first
needs a parsed PDF, which on device means driving the iOS document picker.

### Screen contents script (5 frames)

1. **Clean home with dropzone** — fresh launch, no PDF, header + dropzone + footer.
2. **Post-parse preview** — summary tiles + preview table over 15 sanitised legs.
3. **Export menu** — profile picker and the Download call to action.
4. **Column mapper modal** — open on the default LogTen profile.
5. **Privacy notice** — the modal open over the page, showing the privacy promise.

Frame 3 was previously specced as the profile `<select>` *open*. That cannot be
captured: iOS and macOS render select popovers as native windows outside the
page, so a page screenshot shows the closed control either way. The export bar
carries the same message.

**Don't ship debug-pane or `?debug=1` URLs in any screenshot.**

---

## 9. Build & submit

1. Bump `package.json` version to the iOS-submission target (the iOS-submission PR sets `0.3.0`).
2. On a Mac: `npm run ios:prepare` (added in the iOS-submission PR). Then open `ios/App/App.xcworkspace` in Xcode.
3. In Xcode: select Team in Signing & Capabilities, bump `CFBundleShortVersionString` to match, bump `CFBundleVersion` to the next integer.
4. Product → Archive → Distribute App → App Store Connect.
5. In Store Connect: paste copy from this document into every field, complete the nutrition label, upload screenshots, attach the build.
6. Submit for review.

Apple review typically takes 24–48 h for a first submission.
