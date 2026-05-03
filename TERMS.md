# Terms of Use

Last updated: 2026-05-03

## What this tool does

Logbook PDF Converter is a free, open-source utility that extracts flight-leg data from operator-issued PDF reports and converts it into CSV or JSON files suitable for import into pilot logbook applications.

## How it runs

The tool runs entirely in your browser. PDFs you drop into it are parsed locally; their contents are not uploaded to any server. There is no account, no telemetry, no analytics.

## No warranty

The software is provided "as is" without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement. The maintainer is not liable for any claim, damages, or other liability arising from the use of the software.

## Verify before importing

The structural rules used by the parser cover the layouts the maintainer has tested, but real-world operator PDFs vary. **Always verify the converted output against your source PDF** &mdash; row-for-row date / route / time / aircraft &mdash; before importing it into your logbook of record. Mistakes in flight-time accounting can affect currency, regulatory reporting, and recency calculations; they are your responsibility, not this tool's.

## License

The source code is released under the MIT license. See the `LICENSE` file in the repository.

## Reporting problems

Bugs, parser misses on a real PDF, or feature requests are welcome via GitHub issues. Redact any pilot or crew names before sharing a sample PDF.

## Contact

- **Developer**: Orad Eldar
- **Email**: orad@aero-logic.org
