// Declarative description of every user setting: JSON schema, default and help text.
// Example: SETTINGS['sort.mode'] -> { schema: { type: 'string', enum: [...], default: 'natural' }, description }.
// Edge cases: defaults here must equal core DEFAULT_SETTINGS (a unit test enforces it).
import { DEFAULT_CASE_CYCLE } from '../core/case/formats';
import { DEFAULT_DETECTOR_TOGGLES } from '../core/detectors/types';

export interface SettingSpec {
  readonly key: string;
  readonly schema: Readonly<Record<string, unknown>>;
  readonly description: string;
}

const CASE_CYCLE_ITEM = { type: 'string' };

const DETECTOR_PROPERTIES = Object.fromEntries(
  Object.keys(DEFAULT_DETECTOR_TOGGLES).map((id) => [id, { type: 'boolean', default: true }]),
);

const RECIPE_STEP_SCHEMA = {
  type: 'object',
  required: ['op'],
  additionalProperties: false,
  properties: {
    op: { type: 'string', minLength: 1 },
    args: { type: 'object', additionalProperties: { type: 'string' } },
  },
};

export const SETTINGS: readonly SettingSpec[] = [
  {
    key: 'case.cycle',
    schema: { type: 'array', items: CASE_CYCLE_ITEM, default: [...DEFAULT_CASE_CYCLE] },
    description: 'Order of case formats used by "Switch case". Use format names such as camelCase or snake_case.',
  },
  {
    key: 'case.customActions',
    schema: {
      type: 'array',
      default: [],
      items: {
        type: 'object',
        required: ['id', 'title', 'cycle'],
        properties: { id: { type: 'string' }, title: { type: 'string' }, cycle: { type: 'array', items: CASE_CYCLE_ITEM } },
      },
    },
    description: 'Custom switch-case commands: each gets its own command and menu entry, cycling through its own formats.',
  },
  {
    key: 'case.acronyms',
    schema: { type: 'string', enum: ['preserve', 'normalize'], default: 'preserve' },
    description: 'Keep acronyms upper-case in camelCase/PascalCase (preserve) or treat them like normal words (normalize).',
  },
  {
    key: 'sort.mode',
    schema: { type: 'string', enum: ['natural', 'collator', 'binary'], default: 'natural' },
    description: 'Comparison used by sort commands: natural numbers, locale collator, or plain code-unit order.',
  },
  { key: 'sort.locale', schema: { type: 'string', default: '' }, description: 'BCP 47 locale for sorting. Empty uses the editor locale.' },
  { key: 'sort.numeric', schema: { type: 'boolean', default: true }, description: 'Compare digit sequences numerically in collator mode.' },
  { key: 'increment.step', schema: { type: 'integer', default: 1 }, description: 'Amount added by Increment / Decrement.' },
  { key: 'increment.decimals', schema: { type: 'boolean', default: true }, description: 'Treat 3.14 as one number instead of two integers.' },
  {
    key: 'timestamp.unit',
    schema: { type: 'string', enum: ['auto', 'seconds', 'milliseconds'], default: 'auto' },
    description: 'Unit of epoch values in the timestamp converter. Auto detects seconds vs milliseconds.',
  },
  { key: 'encode.base64UrlSafe', schema: { type: 'boolean', default: false }, description: 'Use the URL-safe Base64 alphabet without padding when encoding.' },
  { key: 'grep.historySize', schema: { type: 'integer', default: 20, minimum: 0 }, description: 'Number of grep patterns remembered.' },
  {
    key: 'emptySelection.behavior',
    schema: { type: 'string', enum: ['word', 'line', 'none'], default: 'word' },
    description: 'What commands operate on when nothing is selected.',
  },
  { key: 'ui.contextMenu', schema: { type: 'boolean', default: true }, description: 'Show the StringDoctor submenu in the editor context menu.' },
  { key: 'ui.statusBar', schema: { type: 'boolean', default: false }, description: 'Show the last action in the status bar; click to repeat it.' },
  { key: 'ui.previewBeforeApply', schema: { type: 'boolean', default: false }, description: 'Open a diff preview before applying risky transforms.' },
  {
    key: 'recipes',
    schema: {
      type: 'array',
      default: [],
      items: {
        type: 'object',
        required: ['id', 'title', 'steps'],
        additionalProperties: false,
        properties: {
          id: { type: 'string', minLength: 1 },
          title: { type: 'string', minLength: 1 },
          steps: { type: 'array', minItems: 1, items: RECIPE_STEP_SCHEMA },
        },
      },
    },
    description: 'Named pipelines of commands that register dynamically under Recipes.',
  },
  { key: 'hover.enabled', schema: { type: 'boolean', default: true }, description: 'Enable inline hover and Quick Fix decoders for encoded values.' },
  {
    key: 'hover.detectors',
    schema: { type: 'object', default: { ...DEFAULT_DETECTOR_TOGGLES }, properties: DETECTOR_PROPERTIES },
    description: 'Enable or disable individual value detectors for hover and code actions.',
  },
];
