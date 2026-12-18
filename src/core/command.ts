// Command contract shared by every core group, the generator, the adapters and recipes.
// Example: a command maps input texts ['fooBar'] to outcomes [ok('foo_bar')].
// Edge cases: output always has the same length as input; failures are per item, never thrown.
import { err, ok, type Result } from './result';
import type { Services } from './services/services';
import type { Settings } from './settings';

/** selection: per target, word fallback. quoted: like selection, but an empty caret picks the quoted string around it. line: per target, whole lines.
 *  document: line-oriented, whole document when nothing is selected. multi: gathers all selections.
 *  subselection: input is the full line of each selection and `context.keys` marks the selected part;
 *  an empty output for a non-empty line means "delete that line". */
export type CommandScope = 'selection' | 'quoted' | 'line' | 'document' | 'multi' | 'subselection' | 'cursor';

type CommandGroup =
  | 'case'
  | 'escape'
  | 'encode'
  | 'numbers'
  | 'sort'
  | 'align'
  | 'filter'
  | 'misc'
  | 'convert'
  | 'generate'
  | 'list'
  | 'util';

type InputKind = 'text' | 'number' | 'pattern';

export interface InputSpec {
  readonly name: string;
  readonly prompt: string;
  readonly kind: InputKind;
  readonly defaultValue?: string;
}

/** Column range (UTF-16 offsets inside a line) of a selected substring used as a key. */
export interface KeyRange {
  readonly start: number;
  readonly end: number;
}

export interface RunContext {
  readonly settings: Settings;
  readonly services: Services;
  readonly tabSize: number;
  /** Values for the command's declared inputs (prompted, or fixed by a recipe step). */
  readonly args: Readonly<Record<string, string>>;
  /** Only for 'subselection' commands: one key range per input line. */
  readonly keys?: readonly KeyRange[];
  /** Editor languageId (e.g. 'typescript', 'go', 'sql', 'python') when invoked from an editor. */
  readonly languageId?: string;
}

export type Outcome = Result<string>;
export type CommandRun = (input: readonly string[], context: RunContext) => readonly Outcome[];

export interface Command {
  readonly id: string;
  readonly title: string;
  readonly group: CommandGroup;
  readonly scope: CommandScope;
  readonly inputs?: readonly InputSpec[];
  readonly run: CommandRun;
}

/** Lifts a single-text transform into a command run that treats every target independently. */
export function perText(transform: (text: string, context: RunContext) => Result<string>): CommandRun {
  return (input, context) => input.map((text) => transform(text, context));
}

/** Same as perText for transforms that cannot fail. */
export function perTextPure(transform: (text: string, context: RunContext) => string): CommandRun {
  return perText((text, context) => ok(transform(text, context)));
}

export function failAll(count: number, message: string): readonly Outcome[] {
  return Array.from({ length: count }, () => err(message));
}

export function succeedAll(texts: readonly string[]): readonly Outcome[] {
  return texts.map((text) => ok(text));
}
