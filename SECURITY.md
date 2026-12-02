# Security Policy

## Threat model

Logbook PDF Converter is a static, client-side app. It has no server, no accounts and no network calls after load. The input is **untrusted PDF files** parsed in the browser with pdf.js, and the output is CSV/JSON files that users open in spreadsheets and logbook apps. Relevant risks therefore include malicious PDFs, spreadsheet formula injection, supply-chain issues in dependencies, and anything that would make flight data leave the browser.

Existing mitigations: pdf.js runs in a Web Worker with `isEvalSupported: false`; input is capped at 25 MB / 200 pages; exported cells with formula leads are neutralised; a strict Content-Security-Policy enforces `connect-src 'self'`; an e2e test fails if any request leaves the origin; Dependabot and `npm audit` run in CI.

## Supported versions

Only the latest release on `main` and the hosted app receive security fixes.

## Reporting a vulnerability

**Please do not open a public issue.** Use either:

1. GitHub's [private vulnerability reporting](https://github.com/orad86/logbook-pdf-converter/security/advisories/new) (preferred), or
2. Email orad@aero-logic.org with "SECURITY" in the subject.

Include what you found, steps or a sample file to reproduce (synthetic data only, never a real logbook), and the impact you expect.

You can expect an acknowledgement within 5 working days and a fix or mitigation plan within 30 days for confirmed issues. We will credit you in the changelog unless you prefer otherwise.

## Out of scope

- Findings that require a compromised browser or device.
- Missing hardening on third-party static hosts the app is deployed to.
- Vulnerabilities in dev-only tooling that is not shipped in the build output.
