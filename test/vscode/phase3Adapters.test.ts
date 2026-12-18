// Adapter tests verifying Phase 3 lazy extras execution, atomic edits, languageId quoting, and recipes.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const hoisted = vi.hoisted(() => {
  class MockPosition {
    constructor(readonly line: number, readonly character: number) {}
    isAfter(other: MockPosition): boolean {
      return this.line > other.line || (this.line === other.line && this.character > other.character);
    }
  }

  class MockRange {
    constructor(readonly start: MockPosition, readonly end: MockPosition) {}
    get isEmpty(): boolean {
      return this.start.line === this.end.line && this.start.character === this.end.character;
    }
  }

  class MockSelection extends MockRange {
    constructor(readonly anchor: MockPosition, readonly active: MockPosition) {
      const rev = anchor.isAfter(active);
      super(rev ? active : anchor, rev ? anchor : active);
    }
  }

  class MockEventEmitter {
    readonly event = () => ({ dispose: () => undefined });
    fire() {}
    dispose() {}
  }

  return { MockPosition, MockRange, MockSelection, MockEventEmitter };
});

const { MockPosition, MockRange, MockSelection } = hoisted;
type MockPosition = InstanceType<typeof MockPosition>;
type MockRange = InstanceType<typeof MockRange>;
type MockSelection = InstanceType<typeof MockSelection>;

interface MockDocument {
  text: string;
  languageId: string;
  eol: number;
  uri: { toString: () => string; scheme: string; path: string };
  readonly lineCount: number;
  lineAt: (line: number) => { readonly text: string; readonly range: MockRange };
  getText: (range?: MockRange) => string;
  positionAt: (offset: number) => MockPosition;
  offsetAt: (point: MockPosition) => number;
}

interface MockEditor {
  document: MockDocument;
  selections: MockSelection[];
  readonly selection: MockSelection;
  options: { tabSize: number };
  editCalls: number;
  edit: (callback: (builder: { replace: (range: MockRange, text: string) => void }) => void) => Promise<boolean>;
}

const state = vi.hoisted(() => ({
  registered: new Map<string, (...args: unknown[]) => unknown>(),
  configValues: new Map<string, unknown>(),
  activeEditor: undefined as MockEditor | undefined,
}));

function sel(start: readonly [number, number], end: readonly [number, number] = start): MockSelection {
  return new MockSelection(new MockPosition(start[0], start[1]), new MockPosition(end[0], end[1]));
}

function makeEditor(initialText: string, selections: MockSelection[], languageId = 'plaintext'): MockEditor {
  const offsetOf = (content: string, point: MockPosition) => {
    const lines = content.split('\n');
    let total = 0;
    for (let i = 0; i < point.line; i += 1) total += (lines[i]?.length ?? 0) + 1;
    return total + point.character;
  };
  const document: MockDocument = {
    text: initialText,
    languageId,
    eol: 1,
    uri: { toString: () => 'file:///workspace/sample.txt', scheme: 'file', path: '/workspace/sample.txt' },
    get lineCount() {
      return this.text.split('\n').length;
    },
    lineAt(line: number) {
      const lineText = this.text.split('\n')[line] ?? '';
      return { text: lineText, range: new MockRange(new MockPosition(line, 0), new MockPosition(line, lineText.length)) };
    },
    getText(range?: MockRange) {
      return range === undefined ? this.text : this.text.slice(offsetOf(this.text, range.start), offsetOf(this.text, range.end));
    },
    positionAt(offset: number) {
      const lines = this.text.slice(0, offset).split('\n');
      return new MockPosition(lines.length - 1, lines.at(-1)?.length ?? 0);
    },
    offsetAt(point: MockPosition) {
      return offsetOf(this.text, point);
    },
  };
  const editor: MockEditor = {
    document,
    selections,
    get selection() {
      return this.selections[0] ?? sel([0, 0]);
    },
    options: { tabSize: 4 },
    editCalls: 0,
    edit(callback) {
      editor.editCalls += 1;
      const edits: Array<{ start: number; end: number; text: string }> = [];
      callback({
        replace(range, newText) {
          edits.push({ start: document.offsetAt(range.start), end: document.offsetAt(range.end), text: newText });
        },
      });
      edits.sort((a, b) => b.start - a.start);
      for (const item of edits) {
        document.text = document.text.slice(0, item.start) + item.text + document.text.slice(item.end);
      }
      return Promise.resolve(true);
    },
  };
  return editor;
}

vi.mock('vscode', () => ({
  Position: hoisted.MockPosition,
  Range: hoisted.MockRange,
  Selection: hoisted.MockSelection,
  EventEmitter: hoisted.MockEventEmitter,
  ConfigurationTarget: { Global: 1 },
  EndOfLine: { LF: 1, CRLF: 2 },
  QuickPickItemKind: { Separator: -1, Default: 0 },
  StatusBarAlignment: { Left: 1, Right: 2 },
  CodeActionKind: { QuickFix: 'quickfix', RefactorRewrite: 'refactor.rewrite' },
  commands: {
    registerCommand(id: string, fn: (...args: unknown[]) => unknown) {
      state.registered.set(id, fn);
      return { dispose: () => state.registered.delete(id) };
    },
    executeCommand: () => Promise.resolve(undefined),
  },
  languages: {
    registerHoverProvider: () => ({ dispose: () => undefined }),
    registerCodeActionsProvider: () => ({ dispose: () => undefined }),
    registerCodeLensProvider: () => ({ dispose: () => undefined }),
  },
  workspace: {
    getConfiguration: () => ({
      get: <T>(key: string, fallback: T): T => (state.configValues.has(key) ? (state.configValues.get(key) as T) : fallback),
      update: () => Promise.resolve(),
    }),
    fs: { isWritableFileSystem: () => true },
    onDidChangeConfiguration: () => ({ dispose: () => undefined }),
    registerTextDocumentContentProvider: () => ({ dispose: () => undefined }),
  },
  window: {
    get activeTextEditor() {
      return state.activeEditor;
    },
    createStatusBarItem: () => ({ text: '', tooltip: '', command: '', show: () => undefined, hide: () => undefined, dispose: () => undefined }),
    showWarningMessage: () => Promise.resolve(undefined),
    showInformationMessage: () => Promise.resolve(undefined),
    showQuickPick: () => Promise.resolve(undefined),
    showInputBox: () => Promise.resolve(undefined),
  },
}));

import { activate } from '../../src/extension';

function makeExtensionContext() {
  const store = new Map<string, unknown>();
  return {
    subscriptions: [] as Array<{ dispose: () => void }>,
    globalState: {
      get: <T>(key: string, fallback: T): T => (store.has(key) ? (store.get(key) as T) : fallback),
      update: (key: string, value: unknown) => {
        store.set(key, value);
        return Promise.resolve();
      },
    },
  };
}

describe('Phase 3 VS Code adapters', () => {
  beforeEach(() => {
    state.registered.clear();
    state.configValues.clear();
    state.activeEditor = undefined;
  });

  it('inserts distinct UUID v4 values across 3 carets in one atomic edit', async () => {
    activate(makeExtensionContext() as never);
    const editor = makeEditor('\n\n', [sel([0, 0]), sel([1, 0]), sel([2, 0])]);
    state.activeEditor = editor;

    await state.registered.get('stringdoctor.generate.uuidV4')?.();

    const lines = editor.document.text.split('\n');
    expect(editor.editCalls).toBe(1);
    expect(lines).toHaveLength(3);
    expect(new Set(lines).size).toBe(3);
    for (const line of lines) expect(line).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('converts JSON -> Go struct and explains selected cron expressions', async () => {
    activate(makeExtensionContext() as never);
    const goEditor = makeEditor('{"user_id":1}', [sel([0, 0])]);
    state.activeEditor = goEditor;
    await state.registered.get('stringdoctor.convert.jsonToGo')?.();
    expect(goEditor.document.text).toBe('type Root struct {\n\tUserID int64 `json:"user_id,omitempty"`\n}');

    const cronEditor = makeEditor('0 9 * * 1-5', [sel([0, 0], [0, 11])]);
    state.activeEditor = cronEditor;
    await state.registered.get('stringdoctor.util.explainCron')?.();
    expect(cronEditor.document.text).toBe('At 09:00, Monday through Friday');
  });

  it('selects quote style from document.languageId for list.toPythonList', async () => {
    activate(makeExtensionContext() as never);
    const pyEditor = makeEditor('alpha\nbeta', [sel([0, 0])], 'python');
    state.activeEditor = pyEditor;
    await state.registered.get('stringdoctor.list.toPythonList')?.();
    expect(pyEditor.document.text).toBe("['alpha', 'beta']");

    const goEditor = makeEditor('alpha\nbeta', [sel([0, 0])], 'go');
    state.activeEditor = goEditor;
    await state.registered.get('stringdoctor.list.toPythonList')?.();
    expect(goEditor.document.text).toBe('["alpha", "beta"]');
  });

  it('executes a user recipe combining core and extras steps cleanly', async () => {
    state.configValues.set('recipes', [
      {
        id: 'team.sql-ids',
        title: 'Clean SQL IN list',
        steps: [{ op: 'filter.trim' }, { op: 'list.toSqlIn' }],
      },
    ]);
    activate(makeExtensionContext() as never);
    const editor = makeEditor('  a \n b  ', [sel([0, 0])]);
    state.activeEditor = editor;

    await state.registered.get('stringdoctor.recipes.run.team.sql-ids')?.();
    expect(editor.document.text).toBe("IN ('a', 'b')");
  });
});
