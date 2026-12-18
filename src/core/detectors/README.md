# `core/detectors`

Offline value detectors for Hover and Code Actions (`timestamp`, `base64`, `url`, `hex`, `color`, `jwt`, `uuid`).

## Add a new value detector
1. Add its id to `DetectorId` and `DEFAULT_DETECTOR_TOGGLES` in `types.ts`.
2. Implement `Detector` (`match` + `decode`) in a sibling file returning `Result<DecodedValue>`.
3. Register it in `DETECTORS` in `registry.ts`, add its setting toggle in `src/vscode/settingsSchema.ts`, and test in `test/core/detectors.test.ts`.
