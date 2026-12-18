// Shared types and default toggles for hover / code-action value detectors.
// Example: Detector.match(text) -> candidates; Detector.decode(candidate, nowMs) -> Result<DecodedValue>.
import type { Result } from '../result';

export type DetectorId = 'timestamp' | 'base64' | 'url' | 'hex' | 'color' | 'jwt' | 'uuid';

export type DetectorToggles = Readonly<Record<DetectorId, boolean>>;

export const DEFAULT_DETECTOR_TOGGLES: DetectorToggles = {
  timestamp: true,
  base64: true,
  url: true,
  hex: true,
  color: true,
  jwt: true,
  uuid: true,
};

export interface Candidate {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

export interface DecodedValue {
  readonly detectorId: DetectorId;
  readonly label: string;
  readonly summary: string;
  readonly replacement: string;
  readonly details: readonly string[];
  readonly warning?: string;
}

export interface Detector {
  readonly id: DetectorId;
  readonly match: (text: string) => readonly Candidate[];
  readonly decode: (candidate: string, nowMs: number) => Result<DecodedValue>;
}

export function regexMatches(text: string, pattern: RegExp): Candidate[] {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const matcher = new RegExp(pattern.source, flags);
  const candidates: Candidate[] = [];
  for (const hit of text.matchAll(matcher)) {
    const value = hit[0];
    if (value.length === 0) continue;
    candidates.push({ value, start: hit.index, end: hit.index + value.length });
  }
  return candidates;
}
