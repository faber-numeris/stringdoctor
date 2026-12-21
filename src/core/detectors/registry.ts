// Detector registry with length guard (4 KB), per-detector toggles and bounded LRU caching.
// Example: detectValues({ text, toggles, nowMs }) -> matching DecodedValue[] at offset or in text.
import { colorDetector } from './colorDetector';
import { base64Detector, hexDetector, urlDetector } from './encodingDetectors';
import { jwtDetector } from './jwtDetector';
import { timestampDetector } from './timestampDetector';
import { DEFAULT_DETECTOR_TOGGLES, type DecodedValue, type Detector, type DetectorToggles } from './types';
import { uuidDetector } from './uuidDetector';

export const MAX_CANDIDATE_LENGTH = 4096;
const CACHE_LIMIT = 200;
const MINUTE_MS = 60_000;

// Ordered from highest-specificity formats (JWT, UUID, Color) to generic encodings.
const DETECTORS: readonly Detector[] = [
  jwtDetector,
  uuidDetector,
  colorDetector,
  urlDetector,
  timestampDetector,
  hexDetector,
  base64Detector,
];

export interface DetectMatch {
  readonly start: number;
  readonly end: number;
  readonly candidate: string;
  readonly decoded: DecodedValue;
}

export interface DetectOptions {
  readonly toggles?: Partial<DetectorToggles>;
  readonly nowMs: number;
}

const cache = new Map<string, readonly DetectMatch[]>();

function cacheKey(text: string, toggles: DetectorToggles, nowMs: number): string {
  const mask = DETECTORS.map((detector) => (toggles[detector.id] ? '1' : '0')).join('');
  const minuteBucket = Math.floor(nowMs / MINUTE_MS);
  return `${mask}:${String(minuteBucket)}:${text}`;
}

function storeCache(key: string, value: readonly DetectMatch[]): void {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) {cache.delete(oldest);}
  }
  cache.set(key, value);
}

function runDetectors(text: string, toggles: DetectorToggles, nowMs: number): DetectMatch[] {
  const matches: DetectMatch[] = [];
  for (const detector of DETECTORS) {
    if (!toggles[detector.id]) {continue;}
    for (const candidate of detector.match(text)) {
      const decoded = detector.decode(candidate.value, nowMs);
      if (decoded.ok) {matches.push({ start: candidate.start, end: candidate.end, candidate: candidate.value, decoded: decoded.value });}
    }
  }
  return matches;
}

export function detectValues(text: string, options: DetectOptions): readonly DetectMatch[] {
  if (text.length === 0 || text.length > MAX_CANDIDATE_LENGTH) {return [];}
  const toggles: DetectorToggles = { ...DEFAULT_DETECTOR_TOGGLES, ...options.toggles };
  const key = cacheKey(text, toggles, options.nowMs);
  const cached = cache.get(key);
  if (cached !== undefined) {return cached;}
  const matches = runDetectors(text, toggles, options.nowMs);
  storeCache(key, matches);
  return matches;
}

export function detectAtOffset(text: string, offset: number, options: DetectOptions): DetectMatch | undefined {
  return detectValues(text, options).find((match) => match.start <= offset && offset <= match.end);
}
