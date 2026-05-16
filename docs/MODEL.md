# The canonical `FlightLeg` model

`src/types/flight.ts` defines the contract between every parser (`InputAdapter`) and every exporter (`OutputAdapter`). A change to this shape ripples through every adapter on both sides.

## Fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `date` | `string` | yes | ISO `YYYY-MM-DD`, UTC date of departure (out). |
| `from` | `string` | yes | ICAO/IATA as printed in the source. |
| `to` | `string` | yes | ICAO/IATA as printed in the source. |
| `outUtc` | `string` | yes | UTC out time, `HH:mm`. |
| `inUtc` | `string` | yes | UTC in time, `HH:mm`. |
| `nextDayArrival` | `boolean` | yes | `true` iff arrival rolled past midnight. |
| `totalTime` | `string` | yes | Block (gate-to-gate) time, `HH:mm`. |
| `night` | `string?` | no | Night time, `HH:mm`. Omit if zero / not provided. |
| `ifr` | `string?` | no | Instrument time, `HH:mm`. Omit if zero / not provided. |
| `aircraftType` | `string` | yes | Type code as printed (`74F`, `C650`, `B744`). |
| `aircraftReg` | `string` | yes | Registration (`4X-ICA`). |
| `pic` | `string?` | no | PIC name as printed. |
| `sic` | `string?` | no | SIC / second-pilot name as printed. Parsers may leave this unset even when the source records a second crew member. |
| `pilotFunction` | `PilotFunction` | yes | Enum: `'PIC' \| 'SIC' \| 'FO' \| 'FOT' \| 'FOS' \| 'CRUISE' \| 'OTHER'`. |
| `pilotFlying` | `boolean?` | no | Pilot flying for this leg. |
| `dayLandings` | `number?` | no | Day landings count. |
| `nightLandings` | `number?` | no | Night landings count. |
| `remarks` | `string?` | no | Free-form. |
| `isSimulator` | `boolean` | yes | `true` for sim / synthetic training rows. |
| `flightNumber` | `string?` | no | If the source provides one. |
| `distanceNm` | `number?` | no | If the source provides one. |

## Versioning

The model has a `MODEL_VERSION` constant in `src/lib/version.ts`. SemVer applies:

- **Patch**: doc-only changes, no behavioural change to projectors.
- **Minor**: add a new optional field. All existing parsers can ignore it. All existing exporters keep working (the new field just doesn't appear in their column lists; users can add it via the column-mapper UI).
- **Major**: rename a field, change a type, change semantics, drop a field. Every parser and exporter needs review. Users' saved column mappings may need migration.

## When you change the model

1. Update `src/types/flight.ts`.
2. Bump `MODEL_VERSION` in `src/lib/version.ts`.
3. Update **every** parser to populate the new field (or at least decide it's intentional that they don't).
4. Update **every** exporter that should expose it.
5. Update this file's table.
6. Add a fixture-backed test.
7. Note the change in `CHANGELOG.md`.

This is the kind of change that earns its own dedicated PR and shouldn't be bundled with feature work.
