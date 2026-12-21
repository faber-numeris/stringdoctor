// Hand-written parser and plain-language explainer for standard 5-field cron expressions.
// Example: explainCron('0 9 * * 1-5') -> ok('At 09:00, Monday through Friday').
// Edge cases: supports */n steps, ranges, lists, JAN-DEC, SUN-SAT, and weekday 7 as Sunday.
import { err, ok, type Result } from '../../result';

const CRON_FIELD_COUNT = 5;
const MAX_MINUTE = 59;
const MAX_HOUR = 23;
const MAX_DOM = 31;
const MIN_POSITIVE = 1;
const MAX_MONTH = 12;
const MAX_DOW = 7;
const DAYS_IN_WEEK = 7;
const PAD_TWO = 2;

const MONTH_NAMES = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const MONTH_ALIASES: Readonly<Record<string, number>> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

const DOW_ALIASES: Readonly<Record<string, number>> = {
  sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6,
};

interface FieldRange {
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly aliases?: Readonly<Record<string, number>>;
}

const MINUTE_SPEC: FieldRange = { label: 'minute', min: 0, max: MAX_MINUTE };
const HOUR_SPEC: FieldRange = { label: 'hour', min: 0, max: MAX_HOUR };
const DOM_SPEC: FieldRange = { label: 'day of month', min: MIN_POSITIVE, max: MAX_DOM };
const MONTH_SPEC: FieldRange = { label: 'month', min: MIN_POSITIVE, max: MAX_MONTH, aliases: MONTH_ALIASES };
const DOW_SPEC: FieldRange = { label: 'day of week', min: 0, max: MAX_DOW, aliases: DOW_ALIASES };

function parseAtom(raw: string, spec: FieldRange): Result<number> {
  const lower = raw.trim().toLowerCase();
  const alias = spec.aliases?.[lower];
  if (alias !== undefined) {return ok(alias);}
  if (!/^\d+$/.test(lower)) {return err(`Invalid ${spec.label} value "${raw}"`);}
  const num = Number(lower);
  if (num < spec.min || num > spec.max) {
    return err(`${spec.label} value ${String(num)} out of range (${String(spec.min)}-${String(spec.max)})`);
  }
  return ok(num);
}

function parseRangePart(rangeText: string, spec: FieldRange): Result<readonly [number, number]> {
  if (rangeText === '*') {return ok([spec.min, spec.max]);}
  const dash = rangeText.indexOf('-');
  if (dash < 0) {
    const single = parseAtom(rangeText, spec);
    return single.ok ? ok([single.value, single.value]) : single;
  }
  const start = parseAtom(rangeText.slice(0, dash), spec);
  const end = parseAtom(rangeText.slice(dash + 1), spec);
  if (!start.ok) {return start;}
  if (!end.ok) {return end;}
  if (end.value < start.value) {return err(`Reversed ${spec.label} range "${rangeText}"`);}
  return ok([start.value, end.value]);
}

function parseSegment(segment: string, spec: FieldRange): Result<string> {
  const slash = segment.indexOf('/');
  const baseText = slash >= 0 ? segment.slice(0, slash) : segment;
  const stepText = slash >= 0 ? segment.slice(slash + 1) : undefined;
  const range = parseRangePart(baseText, spec);
  if (!range.ok) {return range;}
  if (stepText === undefined) {return ok(formatRange(range.value[0], range.value[1], spec));}
  if (!/^\d+$/.test(stepText) || Number(stepText) < 1) {return err(`Invalid ${spec.label} step "${stepText}"`);}
  const scope = baseText === '*' ? '' : ` (${formatRange(range.value[0], range.value[1], spec)})`;
  return ok(`every ${stepText} ${spec.label}s${scope}`);
}

function normalizeName(value: number, spec: FieldRange): string {
  if (spec.label === 'month') {return MONTH_NAMES[value] ?? String(value);}
  if (spec.label === 'day of week') {return WEEKDAY_NAMES[value % DAYS_IN_WEEK] ?? String(value);}
  return String(value);
}

function formatRange(start: number, end: number, spec: FieldRange): string {
  if (start === spec.min && end === spec.max) {return `every ${spec.label}`;}
  if (start === end) {return normalizeName(start, spec);}
  return `${normalizeName(start, spec)} through ${normalizeName(end, spec)}`;
}

function parseField(raw: string, spec: FieldRange): Result<readonly string[]> {
  if (raw === '*') {return ok([]);}
  const parts: string[] = [];
  for (const segment of raw.split(',')) {
    const parsed = parseSegment(segment, spec);
    if (!parsed.ok) {return parsed;}
    parts.push(parsed.value);
  }
  return ok(parts);
}

function formatMinuteClause(minParts: readonly string[]): string {
  if (minParts.length === 0) {return 'every minute';}
  const joined = minParts.join(', ');
  return joined.startsWith('every ') ? joined : `minute ${joined}`;
}

interface FieldText {
  readonly raw: string;
  readonly parts: readonly string[];
}

function describeTime(minute: FieldText, hour: FieldText): string {
  if (/^\d+$/.test(minute.raw) && /^\d+$/.test(hour.raw)) {
    return `At ${hour.raw.padStart(PAD_TWO, '0')}:${minute.raw.padStart(PAD_TWO, '0')}`;
  }
  if (minute.raw === '*' && hour.raw === '*') {return 'Every minute';}
  const minClause = formatMinuteClause(minute.parts);
  return hour.parts.length > 0 ? `${minClause}, hour ${hour.parts.join(', ')}` : minClause;
}

function appendSection(out: string[], values: readonly string[] | undefined, format: (joined: string) => string): void {
  if (values !== undefined && values.length > 0) {out.push(format(values.join(', ')));}
}

const CRON_SPECS = [MINUTE_SPEC, HOUR_SPEC, DOM_SPEC, MONTH_SPEC, DOW_SPEC] as const;

function parseAllFields(fields: readonly string[]): Result<readonly (readonly string[])[]> {
  const parsed: (readonly string[])[] = [];
  for (let i = 0; i < CRON_SPECS.length; i += 1) {
    const res = parseField(fields[i] ?? '*', CRON_SPECS[i] ?? MINUTE_SPEC);
    if (!res.ok) {return res;}
    parsed.push(res.value);
  }
  return ok(parsed);
}

export function explainCron(expression: string): Result<string> {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== CRON_FIELD_COUNT) {
    return err(`Expected 5 cron fields (minute hour day-of-month month day-of-week), got ${String(fields.length)}`);
  }
  const parsed = parseAllFields(fields);
  if (!parsed.ok) {return parsed;}
  const minute: FieldText = { raw: fields[0] ?? '*', parts: parsed.value[0] ?? [] };
  const hour: FieldText = { raw: fields[1] ?? '*', parts: parsed.value[1] ?? [] };
  const parts = [describeTime(minute, hour)];
  appendSection(parts, parsed.value[2], (joined) => `on day ${joined} of the month`);
  appendSection(parts, parsed.value[3], (joined) => `in ${joined}`);
  appendSection(parts, parsed.value[4], (joined) => joined);
  return ok(parts.join(', '));
}
