// Command table for the "escape" group: escape/unescape/toggle per language plus Unicode extras.
// Example: 'escape.java' escapes, 'escape.unescapeJava' unescapes, 'escape.toggleJava' auto-detects.
// Edge cases: unescape never throws; the Unicode extras are per-selection like the rest.
import { type Command, perTextPure } from '../command';
import { ESCAPE_LANGUAGES, toggleEscape } from './languages';
import {
  fromUnicodeEscapes, normalizeText, stripDiacritics, toUnicodeEscapes, type NormalizationForm,
} from './unicode';

function capitalizeKey(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

function make(id: string, title: string, transform: (text: string) => string): Command {
  return { id: `escape.${id}`, title, group: 'escape', scope: 'selection', run: perTextPure(transform) };
}

const languageCommands: readonly Command[] = ESCAPE_LANGUAGES.flatMap((language) => [
  make(language.key, `Escape ${language.title}`, language.escape),
  make(`unescape${capitalizeKey(language.key)}`, `Unescape ${language.title}`, language.unescape),
  make(`toggle${capitalizeKey(language.key)}`, `Toggle escape ${language.title}`, (text) => toggleEscape(language, text)),
]);

const NORMALIZATION_FORMS: readonly NormalizationForm[] = ['NFC', 'NFD', 'NFKC', 'NFKD'];

const normalizationCommands: readonly Command[] = NORMALIZATION_FORMS.map((form) =>
  make(`normalize${form}`, `Unicode normalize ${form}`, (text) => normalizeText(text, form)),
);

export const ESCAPE_COMMANDS: readonly Command[] = [
  ...languageCommands,
  make('diacriticsToAscii', 'Diacritics to ASCII', stripDiacritics),
  make('nonAsciiToUnicode', 'Non-ASCII to \\uXXXX', toUnicodeEscapes),
  make('unicodeToString', '\\uXXXX to string', fromUnicodeEscapes),
  ...normalizationCommands,
];
