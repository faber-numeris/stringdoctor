import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nodeRuntimeServices } from '../../src/vscode/services/nodeServices';

const hoisted = vi.hoisted(() => {
  class MockPosition {
    constructor(readonly line: number, readonly character: number) {}
    isAfter(other: MockPosition): boolean {
      return this.line > other.line || (this.line === other.line && this.character > other.character);
    }
  }

  class MockRange {
    constructor(readonly start: MockPosition, readonly end: MockPosition) {}
  }

  class MockSelection extends MockRange {
    constructor(readonly anchor: MockPosition, readonly active: MockPosition) {
      const reverse = anchor.isAfter(active);
      super(reverse ? active : anchor, reverse ? anchor : active);
    }
    get isEmpty(): boolean {
      return this.anchor.line === this.active.line && this.anchor.character === this.active.character;
    }
  }

  class MockEventEmitter {
    readonly event = () => ({ dispose: () => undefined });
    fire() {}
    dispose() {}
  }

  class MockCodeLens {
    constructor(readonly range: MockRange, readonly command?: unknown) {}
  }

  class MockMarkdownString {
    value = '';
    appendMarkdown(text: string) {
      this.value += text;
    }
  }

  class MockHover {
    constructor(readonly contents: MockMarkdownString, readonly range?: MockRange) {}
  }

  class MockCodeAction {
    edit?: unknown;
    constructor(readonly title: string, readonly kind?: string) {}
  }

  class MockWorkspaceEdit {
    readonly edits: unknown[] = [];
    get size() {
      return this.edits.length;
    }
    replace(...args: unknown[]) {
      this.edits.push(args);
    }
  }

  return { MockPosition, MockRange, MockSelection, MockEventEmitter, MockCodeLens, MockMarkdownString, MockHover, MockCodeAction, MockWorkspaceEdit };
});

const { MockPosition, MockRange, MockSelection } = hoisted;
type MockPosition = InstanceType<typeof MockPosition>;
type MockRange = InstanceType<typeof MockRange>;
type MockSelection = InstanceType<typeof MockSelection>;

const state = vi.hoisted(() => ({
  registered: new Map<string, (...args: unknown[]) => unknown>(),
  configListeners: [] as Array<(event: { affectsConfiguration: (section: string) => boolean }) => void>,
  configValues: new Map<string, unknown>(),
  writableSchemes: new Map<string, boolean>([['file', true], ['readonly', false]]),
  quickPickQueue: [] as Array<(items: unknown[]) => unknown>,
  inputBoxQueue: [] as Array<string | undefined>,
  warnings: [] as string[],
  infos: [] as string[],
  statusItems: [] as Array<{ text: string; tooltip: string; command: string; visible: boolean; show: () => void; hide: () => void; dispose: () => void }>,
  activeEditor: undefined as MockEditor | undefined,
}));

interface MockEditor {
  document: MockDocument;
  selections: MockSelection[];
  options: { tabSize: number };
  editCalls: number;
  edit: (callback: (builder: { replace: (range: MockRange, text: string) => void }) => void) => Promise<boolean>;
}

interface MockDocument {
  text: string;
  eol: number;
  uri: { scheme: string };
  readonly lineCount: number;
  lineAt: (line: number) => { readonly text: string };
  getText: (range?: MockRange) => string;
  positionAt: (offset: number) => MockPosition;
}

function makeDocument(initialText: string, eol = 1, scheme = 'file'): MockDocument {
  const split = (content: string) => content.split(eol === 2 ? '\r\n' : '\n');
  const offsetOf = (content: string, point: MockPosition) => {
    const lines = split(content);
    const eolLen = eol === 2 ? 2 : 1;
    let offset = 0;
    for (let i = 0; i < point.line; i += 1) offset += (lines[i]?.length ?? 0) + eolLen;
    return offset + point.character;
  };
  return {
    text: initialText,
    eol,
    uri: { scheme },
    get lineCount() {
      return split(this.text).length;
    },
    lineAt(line: number) {
      return { text: split(this.text)[line] ?? '' };
    },
    getText(range?: MockRange) {
      if (range === undefined) return this.text;
      return this.text.slice(offsetOf(this.text, range.start), offsetOf(this.text, range.end));
    },
    positionAt(offset: number) {
      const eolSeq = eol === 2 ? '\r\n' : '\n';
      const lines = this.text.slice(0, offset).split(eolSeq);
      return new MockPosition(lines.length - 1, lines.at(-1)?.length ?? 0);
    },
  };
}

function makeEditor(text: string, selections: MockSelection[], options: { eol?: number; scheme?: string } = {}): MockEditor {
  const { eol = 1, scheme = 'file' } = options;
  const document = makeDocument(text, eol, scheme);
  const offsetOf = (point: MockPosition) => {
    const eolSeq = document.eol === 2 ? '\r\n' : '\n';
    const lines = document.text.split(eolSeq);
    let total = 0;
    for (let i = 0; i < point.line; i += 1) total += (lines[i]?.length ?? 0) + eolSeq.length;
    return total + point.character;
  };
  return {
    document,
    selections,
    options: { tabSize: 4 },
    editCalls: 0,
    edit(callback) {
      this.editCalls += 1;
      const replacements: Array<{ start: number; end: number; text: string }> = [];
      callback({
        replace(range, newText) {
          replacements.push({ start: offsetOf(range.start), end: offsetOf(range.end), text: newText });
        },
      });
      replacements.sort((a, b) => b.start - a.start);
      for (const item of replacements) {
        document.text = document.text.slice(0, item.start) + item.text + document.text.slice(item.end);
      }
      return Promise.resolve(true);
    },
  };
}

vi.mock('vscode', () => ({
  Position: hoisted.MockPosition,
  Range: hoisted.MockRange,
  Selection: hoisted.MockSelection,
  EventEmitter: hoisted.MockEventEmitter,
  CodeLens: hoisted.MockCodeLens,
  MarkdownString: hoisted.MockMarkdownString,
  Hover: hoisted.MockHover,
  CodeAction: hoisted.MockCodeAction,
  WorkspaceEdit: hoisted.MockWorkspaceEdit,
  CodeActionKind: { QuickFix: 'quickfix', RefactorRewrite: 'refactor.rewrite' },
  Uri: { parse: (raw: string) => ({ toString: () => raw, scheme: raw.split(':')[0] ?? 'file' }) },
  EndOfLine: { LF: 1, CRLF: 2 },
  QuickPickItemKind: { Separator: -1, Default: 0 },
  StatusBarAlignment: { Left: 1, Right: 2 },
  ProgressLocation: { Notification: 15 },
  commands: {
    registerCommand(id: string, fn: (...args: unknown[]) => unknown) {
      state.registered.set(id, fn);
      return { dispose: () => state.registered.delete(id) };
    },
  },
  languages: {
    registerHoverProvider: () => ({ dispose: () => undefined }),
    registerCodeActionsProvider: () => ({ dispose: () => undefined }),
    registerCodeLensProvider: () => ({ dispose: () => undefined }),
  },
  workspace: {
    registerTextDocumentContentProvider: () => ({ dispose: () => undefined }),
    getConfiguration: () => ({
      get: <T>(key: string, fallback: T): T => (state.configValues.has(key) ? (state.configValues.get(key) as T) : fallback),
    }),
    fs: { isWritableFileSystem: (scheme: string) => state.writableSchemes.get(scheme) },
    onDidChangeConfiguration: (listener: (event: { affectsConfiguration: (section: string) => boolean }) => void) => {
      state.configListeners.push(listener);
      return { dispose: () => undefined };
    },
  },
  window: {
    get activeTextEditor() {
      return state.activeEditor;
    },
    showQuickPick: (items: unknown[]) => Promise.resolve(state.quickPickQueue.shift()?.(items)),
    showInputBox: () => Promise.resolve(state.inputBoxQueue.shift()),
    showWarningMessage: (msg: string) => {
      state.warnings.push(msg);
    },
    showInformationMessage: (msg: string) => {
      state.infos.push(msg);
    },
    createStatusBarItem: () => {
      const item = {
        text: '',
        tooltip: '',
        command: '',
        visible: false,
        show() {
          this.visible = true;
        },
        hide() {
          this.visible = false;
        },
        dispose: () => undefined,
      };
      state.statusItems.push(item);
      return item;
    },
    withProgress: async (_opts: unknown, task: (progress: unknown, token: { isCancellationRequested: boolean }) => Promise<unknown>) =>
      task({}, { isCancellationRequested: false }),
  },
}));

import { activate } from '../../src/extension';
import { activate as activateWeb } from '../../src/extension.web';

function makeContext() {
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

describe('vscode adapters', () => {
  beforeEach(() => {
    state.registered.clear();
    state.configListeners.length = 0;
    state.configValues.clear();
    state.quickPickQueue.length = 0;
    state.inputBoxQueue.length = 0;
    state.warnings.length = 0;
    state.infos.length = 0;
    state.statusItems.length = 0;
    state.activeEditor = undefined;
  });

  it('activates quickly, toggles status bar on config change, and runs a core command in one atomic edit', async () => {
    const context = makeContext();
    const start = performance.now();
    activate(context as never);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(50);
    expect(state.registered.has('stringdoctor.case.switch')).toBe(true);
    expect(state.statusItems[0]?.visible).toBe(false);

    state.configValues.set('ui.statusBar', true);
    state.configValues.set('case.customActions', [{ id: 'myCycle', title: 'My Cycle', cycle: ['snake_case', 'PascalCase'] }]);
    for (const listener of state.configListeners) listener({ affectsConfiguration: (s) => s === 'stringdoctor' });
    expect(state.statusItems[0]?.visible).toBe(true);
    expect(state.registered.has('stringdoctor.case.custom.myCycle')).toBe(true);

    const editor = makeEditor('fooBar bazQux', [
      new MockSelection(new MockPosition(0, 2), new MockPosition(0, 2)),
      new MockSelection(new MockPosition(0, 7), new MockPosition(0, 13)),
    ]);
    state.activeEditor = editor;

    await (state.registered.get('stringdoctor.case.toSnake') as () => Promise<void>)();
    expect(editor.document.text).toBe('foo_bar baz_qux');
    expect(editor.editCalls).toBe(1);
    expect(editor.selections.map((s) => editor.document.getText(s))).toEqual(['foo_bar', 'baz_qux']);
    expect(state.statusItems[0]?.text).toBe('$(wand) To snake_case');

    await (state.registered.get('stringdoctor.case.custom.myCycle') as () => Promise<void>)();
    expect(editor.document.text).toBe('FooBar BazQux');
  });

  it('activates cleanly for the web entry point', async () => {
    activateWeb(makeContext() as never);
    const editor = makeEditor('abc', [new MockSelection(new MockPosition(0, 0), new MockPosition(0, 3))]);
    state.activeEditor = editor;
    await (state.registered.get('stringdoctor.encode.sha256') as () => Promise<void>)();
    expect(editor.document.text).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('warns once when some selections fail in a multi-cursor edit', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('a\n10', [
      new MockSelection(new MockPosition(0, 0), new MockPosition(0, 1)),
      new MockSelection(new MockPosition(1, 0), new MockPosition(1, 2)),
    ]);
    state.activeEditor = editor;
    await (state.registered.get('stringdoctor.numbers.increment') as () => Promise<void>)();
    expect(editor.document.text).toBe('a\n11');
    expect(state.warnings[0]).toBe('1 of 2 selections skipped: No numbers found');
  });

  it('uses progress wrapper on large documents (> 5 MB)', async () => {
    activate(makeContext() as never);
    const big = 'a'.repeat(2_500_005);
    const editor = makeEditor(big, [new MockSelection(new MockPosition(0, 0), new MockPosition(0, 0))]);
    state.activeEditor = editor;
    await (state.registered.get('stringdoctor.case.upper') as () => Promise<void>)();
    expect(editor.document.text.startsWith('AAAA')).toBe(true);
  });

  it('preserves CRLF line endings on multi-line edits', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('b\r\na\r\n', [new MockSelection(new MockPosition(0, 0), new MockPosition(0, 0))], { eol: 2 });
    state.activeEditor = editor;
    await (state.registered.get('stringdoctor.sort.caseSensitiveAsc') as () => Promise<void>)();
    expect(editor.document.text).toBe('a\r\nb\r\n');
  });

  it('warns and refuses to edit read-only documents', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('fooBar', [new MockSelection(new MockPosition(0, 0), new MockPosition(0, 6))], { scheme: 'readonly' });
    state.activeEditor = editor;
    await (state.registered.get('stringdoctor.case.toSnake') as () => Promise<void>)();
    expect(editor.document.text).toBe('fooBar');
    expect(state.warnings[0]).toMatch(/read-only/i);
  });

  it('prompts for grep pattern, records history, and repeats last action without re-prompting', async () => {
    const context = makeContext();
    activate(context as never);
    await (state.registered.get('stringdoctor.menu.repeatLast') as () => Promise<void>)();
    expect(state.infos[0]).toMatch(/No previous action/);

    const editor = makeEditor('apple\nBanana\napricot', [new MockSelection(new MockPosition(0, 0), new MockPosition(0, 0))]);
    state.activeEditor = editor;
    state.inputBoxQueue.push('banana');
    state.quickPickQueue.push(() => 'Ignore case');
    await (state.registered.get('stringdoctor.filter.grep') as () => Promise<void>)();
    expect(editor.document.text).toBe('Banana');
    expect(context.globalState.get<string[]>('stringdoctor.grepHistory', [])).toEqual(['banana']);

    editor.document.text = 'one\nBANANA\ntwo';
    await (state.registered.get('stringdoctor.menu.repeatLast') as () => Promise<void>)();
    expect(editor.document.text).toBe('BANANA');
  });

  it('opens the grouped Quick Pick menu with Recently Used items and runs selected command', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('abc', [new MockSelection(new MockPosition(0, 0), new MockPosition(0, 3))]);
    state.activeEditor = editor;

    state.quickPickQueue.push((items) => (items as Array<{ commandId?: string }>).find((item) => item.commandId === 'encode.sha256'));
    await (state.registered.get('stringdoctor.menu.open') as () => Promise<void>)();
    expect(editor.document.text).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

    let sawRecent = false;
    state.quickPickQueue.push((items) => {
      const typed = items as Array<{ label: string; commandId?: string }>;
      sawRecent = typed[0]?.label === 'Recently Used' && typed[1]?.commandId === 'encode.sha256';
      return undefined;
    });
    await (state.registered.get('stringdoctor.menu.open') as () => Promise<void>)();
    expect(sawRecent).toBe(true);
  });

  it('supports editor-only actions: selectAllOccurrences and CamelHumps extend/shrink', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('fooBar fooBarBaz fooBar', [new MockSelection(new MockPosition(0, 1), new MockPosition(0, 1))]);
    state.activeEditor = editor;

    await (state.registered.get('stringdoctor.misc.selectAllOccurrences') as () => Promise<void>)();
    expect(editor.selections.length).toBe(3);

    editor.selections = [new MockSelection(new MockPosition(0, 7), new MockPosition(0, 7))];
    await (state.registered.get('stringdoctor.misc.extendSelectionCamelHumps') as () => Promise<void>)();
    expect(editor.document.getText(editor.selections[0])).toBe('foo');
    await (state.registered.get('stringdoctor.misc.extendSelectionCamelHumps') as () => Promise<void>)();
    expect(editor.document.getText(editor.selections[0])).toBe('fooBar');
    await (state.registered.get('stringdoctor.misc.shrinkSelectionCamelHumps') as () => Promise<void>)();
    expect(editor.document.getText(editor.selections[0])).toBe('foo');
  });

  it('loads nodeRuntimeServices cleanly', () => {
    expect(typeof nodeRuntimeServices.now()).toBe('number');
  });
});
