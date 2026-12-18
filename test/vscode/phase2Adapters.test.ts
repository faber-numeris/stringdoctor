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
    contains(point: MockPosition): boolean {
      const afterStart = point.line > this.start.line || (point.line === this.start.line && point.character >= this.start.character);
      const beforeEnd = point.line < this.end.line || (point.line === this.end.line && point.character <= this.end.character);
      return afterStart && beforeEnd;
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
    readonly entries: Array<{ uri: unknown; range: MockRange; newText: string; metadata?: unknown }> = [];
    get size() {
      return this.entries.length;
    }
    replace(...args: unknown[]) {
      const [uri, range, newText, metadata] = args as [unknown, MockRange, string, unknown];
      this.entries.push({ uri, range, newText, metadata });
    }
  }

  return { MockPosition, MockRange, MockSelection, MockEventEmitter, MockCodeLens, MockMarkdownString, MockHover, MockCodeAction, MockWorkspaceEdit };
});

const { MockPosition, MockRange, MockSelection, MockWorkspaceEdit } = hoisted;
type MockPosition = InstanceType<typeof MockPosition>;
type MockRange = InstanceType<typeof MockRange>;
type MockSelection = InstanceType<typeof MockSelection>;
type MockWorkspaceEdit = InstanceType<typeof MockWorkspaceEdit>;

interface MockDocument {
  text: string;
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
  edit: (callback: (builder: { replace: (range: MockRange, text: string) => void }) => void) => Promise<boolean>;
}

const state = vi.hoisted(() => ({
  registered: new Map<string, (...args: unknown[]) => unknown>(),
  configValues: new Map<string, unknown>(),
  configUpdates: [] as Array<{ key: string; value: unknown }>,
  quickPickQueue: [] as Array<(items: unknown[]) => unknown>,
  inputBoxQueue: [] as Array<string | undefined>,
  infoResponseQueue: [] as Array<string | undefined>,
  warnings: [] as string[],
  infos: [] as string[],
  statusMessages: [] as string[],
  clipboardText: '',
  openedDocs: [] as Array<{ content: string; language: string }>,
  workspaceDocs: new Map<string, MockDocument>(),
  appliedWorkspaceEdits: [] as Array<{ edit: MockWorkspaceEdit; metadata?: unknown }>,
  diffCalls: [] as unknown[],
  renameResult: undefined as MockWorkspaceEdit | undefined,
  hoverProvider: undefined as { provideHover: (doc: MockDocument, pos: MockPosition) => Promise<unknown> } | undefined,
  codeActionProvider: undefined as { provideCodeActions: (doc: MockDocument, range: MockRange) => Promise<unknown[]> } | undefined,
  contentProvider: undefined as { provideTextDocumentContent: (uri: { toString: () => string }) => string } | undefined,
  codeLensProvider: undefined as { provideCodeLenses: (doc: MockDocument) => unknown[] } | undefined,
  activeEditor: undefined as MockEditor | undefined,
}));

function sel(start: readonly [number, number], end: readonly [number, number] = start): MockSelection {
  return new MockSelection(new MockPosition(start[0], start[1]), new MockPosition(end[0], end[1]));
}

function makeDocument(initialText: string, path = '/workspace/a.ts'): MockDocument {
  const offsetOf = (content: string, point: MockPosition) => {
    const lines = content.split('\n');
    let total = 0;
    for (let i = 0; i < point.line; i += 1) total += (lines[i]?.length ?? 0) + 1;
    return total + point.character;
  };
  return {
    text: initialText,
    eol: 1,
    uri: { toString: () => `file://${path}`, scheme: 'file', path },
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
}

function makeEditor(text: string, selections: MockSelection[], path = '/workspace/a.ts'): MockEditor {
  const document = makeDocument(text, path);
  return {
    document,
    selections,
    get selection() {
      return this.selections[0] ?? sel([0, 0]);
    },
    options: { tabSize: 4 },
    edit(callback) {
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
  ConfigurationTarget: { Global: 1, Workspace: 2 },
  EndOfLine: { LF: 1, CRLF: 2 },
  QuickPickItemKind: { Separator: -1, Default: 0 },
  StatusBarAlignment: { Left: 1, Right: 2 },
  ProgressLocation: { Notification: 15 },
  Uri: { parse: (raw: string) => ({ toString: () => raw, scheme: raw.split(':')[0] ?? 'file', path: raw }) },
  commands: {
    registerCommand(id: string, fn: (...args: unknown[]) => unknown) {
      state.registered.set(id, fn);
      return { dispose: () => state.registered.delete(id) };
    },
    executeCommand: (cmd: string, ...args: unknown[]) => {
      if (cmd === 'vscode.diff') state.diffCalls.push(args);
      if (cmd === 'vscode.executeDocumentRenameProvider') return Promise.resolve(state.renameResult);
      return Promise.resolve(undefined);
    },
  },
  languages: {
    registerHoverProvider: (_sel: unknown, provider: typeof state.hoverProvider) => {
      state.hoverProvider = provider;
      return { dispose: () => undefined };
    },
    registerCodeActionsProvider: (_sel: unknown, provider: typeof state.codeActionProvider) => {
      state.codeActionProvider = provider;
      return { dispose: () => undefined };
    },
    registerCodeLensProvider: (_sel: unknown, provider: typeof state.codeLensProvider) => {
      state.codeLensProvider = provider;
      return { dispose: () => undefined };
    },
  },
  workspace: {
    workspaceFolders: [{ uri: { toString: () => 'file:///workspace' } }],
    registerTextDocumentContentProvider: (_scheme: string, provider: typeof state.contentProvider) => {
      state.contentProvider = provider;
      return { dispose: () => undefined };
    },
    getConfiguration: () => ({
      get: <T>(key: string, fallback: T): T => (state.configValues.has(key) ? (state.configValues.get(key) as T) : fallback),
      update: (key: string, value: unknown) => {
        state.configValues.set(key, value);
        state.configUpdates.push({ key, value });
        return Promise.resolve();
      },
    }),
    fs: { isWritableFileSystem: () => true },
    onDidChangeConfiguration: () => ({ dispose: () => undefined }),
    findFiles: () => Promise.resolve([...state.workspaceDocs.values()].map((d) => d.uri)),
    openTextDocument: (input: { toString?: () => string; content?: string; language?: string }) => {
      if (typeof input.content === 'string') {
        const doc = makeDocument(input.content, '/untitled');
        state.openedDocs.push({ content: input.content, language: input.language ?? 'plaintext' });
        return Promise.resolve(doc);
      }
      return Promise.resolve(state.workspaceDocs.get(input.toString?.() ?? ''));
    },
    applyEdit: (edit: MockWorkspaceEdit, metadata?: unknown) => {
      state.appliedWorkspaceEdits.push({ edit, metadata });
      return Promise.resolve(true);
    },
  },
  env: { clipboard: { readText: () => Promise.resolve(state.clipboardText) } },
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
      return Promise.resolve(state.infoResponseQueue.shift());
    },
    setStatusBarMessage: (msg: string) => {
      state.statusMessages.push(msg);
      return { dispose: () => undefined };
    },
    showTextDocument: () => Promise.resolve(undefined),
    createStatusBarItem: () => ({ text: '', tooltip: '', command: '', show: () => undefined, hide: () => undefined, dispose: () => undefined }),
    withProgress: async (_opts: unknown, task: (p: unknown, t: { isCancellationRequested: boolean }) => Promise<unknown>) =>
      task({}, { isCancellationRequested: false }),
  },
}));

import { activate } from '../../src/extension';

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

describe('Phase 2 adapters', () => {
  beforeEach(() => {
    state.registered.clear();
    state.configValues.clear();
    state.configUpdates.length = 0;
    state.quickPickQueue.length = 0;
    state.inputBoxQueue.length = 0;
    state.infoResponseQueue.length = 0;
    state.warnings.length = 0;
    state.infos.length = 0;
    state.statusMessages.length = 0;
    state.openedDocs.length = 0;
    state.workspaceDocs.clear();
    state.appliedWorkspaceEdits.length = 0;
    state.diffCalls.length = 0;
    state.renameResult = undefined;
    state.clipboardText = '';
    state.activeEditor = undefined;
  });

  it('executes built-in recipes, previews recipes, saves recent actions, exports and imports', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('  b \n a \n b ', [sel([0, 0])]);
    state.activeEditor = editor;

    await (state.registered.get('stringdoctor.recipes.run.builtin.clean-ids') as () => Promise<void>)();
    expect(editor.document.text).toBe('a,b');

    editor.document.text = '  z \n a ';
    state.quickPickQueue.push((items) => (items as Array<{ recipe: { id: string } }>).find((i) => i.recipe.id === 'builtin.sorted-unique-lines'));
    state.infoResponseQueue.push('Apply');
    await (state.registered.get('stringdoctor.recipes.runPreview') as () => Promise<void>)();
    expect(state.diffCalls).toHaveLength(1);
    expect(editor.document.text).toBe('a\nz');

    await (state.registered.get('stringdoctor.case.upper') as () => Promise<void>)();
    await (state.registered.get('stringdoctor.filter.trim') as () => Promise<void>)();
    state.inputBoxQueue.push('2', 'Upper & Trim');
    await (state.registered.get('stringdoctor.recipes.saveRecent') as () => Promise<void>)();
    const saved = state.configUpdates.at(-1)?.value as Array<{ id: string; steps: Array<{ op: string }> }>;
    expect(saved[0]?.id).toBe('custom.upper-trim');
    expect(saved[0]?.steps.map((s) => s.op)).toEqual(['case.upper', 'filter.trim']);

    await (state.registered.get('stringdoctor.recipes.export') as () => Promise<void>)();
    expect(state.openedDocs[0]?.language).toBe('json');

    state.inputBoxQueue.push('[{"id":"team.slug","title":"Team Slug","steps":[{"op":"filter.trim"},{"op":"case.toKebab"}]}]');
    await (state.registered.get('stringdoctor.recipes.import') as () => Promise<void>)();
    expect(state.infos.at(-1)).toMatch(/Imported 1 recipe/);
  });

  it('supports rename-aware case switching with provider and plain-edit fallback', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('fooBar', [sel([0, 2])]);
    state.activeEditor = editor;

    const renameEdit = new MockWorkspaceEdit();
    renameEdit.replace(editor.document.uri, new MockRange(new MockPosition(0, 0), new MockPosition(0, 6)), 'foo-bar');
    state.renameResult = renameEdit;
    await (state.registered.get('stringdoctor.case.switchAndRename') as () => Promise<void>)();
    expect(state.appliedWorkspaceEdits).toHaveLength(1);

    state.renameResult = undefined;
    await (state.registered.get('stringdoctor.case.switchAndRename') as () => Promise<void>)();
    expect(editor.document.text).toBe('foo-bar');
    expect(state.statusMessages[0]).toMatch(/Rename provider unavailable/);
  });

  it('supports case-preserving replace across file and workspace with confirmation metadata', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('fooBar foo_bar FOO_BAR', [sel([0, 0])]);
    state.activeEditor = editor;

    state.inputBoxQueue.push('fooBar', 'bazQux');
    state.quickPickQueue.push(() => 'Current file');
    await (state.registered.get('stringdoctor.case.replacePreservingCase') as () => Promise<void>)();
    expect(editor.document.text).toBe('bazQux baz_qux BAZ_QUX');

    const docA = makeDocument('const fooBar = 1; // FOO_BAR', '/workspace/x.ts');
    state.workspaceDocs.set(docA.uri.toString(), docA);
    state.inputBoxQueue.push('fooBar', 'bazQux');
    state.quickPickQueue.push(() => 'Workspace');
    await (state.registered.get('stringdoctor.case.replacePreservingCase') as () => Promise<void>)();
    const lastEdit = state.appliedWorkspaceEdits.at(-1);
    expect(lastEdit?.metadata).toEqual({ isRefactoring: true });
    expect(lastEdit?.edit.entries[0]?.newText).toBe('const bazQux = 1; // BAZ_QUX');
    expect(lastEdit?.edit.entries[0]?.metadata).toEqual({ needsConfirmation: true, label: 'Replace preserving case' });
  });

  it('provides hover decoders and Quick Fix code actions', async () => {
    activate(makeContext() as never);
    const b64Doc = makeDocument('secret = "aGVsbG8gd29ybGQ="');
    const hover = (await state.hoverProvider?.provideHover(b64Doc, new MockPosition(0, 12))) as { contents: { value: string } } | undefined;
    expect(hover?.contents.value).toMatch(/Base64/);
    expect(hover?.contents.value).toMatch(/hello world/);

    const actions = (await state.codeActionProvider?.provideCodeActions(
      b64Doc,
      new MockRange(new MockPosition(0, 12), new MockPosition(0, 12)),
    )) as Array<{ title: string; edit: MockWorkspaceEdit }>;
    expect(actions[0]?.title).toBe('StringDoctor: Replace with decoded Base64');
    expect(actions[0]?.edit.entries[0]?.newText).toBe('hello world');
  });

  it('disables hover when toggled off and cancels preview grep cleanly', async () => {
    activate(makeContext() as never);
    const b64Doc = makeDocument('secret = "aGVsbG8gd29ybGQ="');
    state.configValues.set('hover.enabled', false);
    expect(await state.hoverProvider?.provideHover(b64Doc, new MockPosition(0, 12))).toBeUndefined();
    expect(await state.codeActionProvider?.provideCodeActions(b64Doc, new MockRange(new MockPosition(0, 12), new MockPosition(0, 12)))).toEqual([]);

    const editor = makeEditor('keep\ndrop', [sel([0, 0])]);
    state.activeEditor = editor;
    state.inputBoxQueue.push('keep');
    state.quickPickQueue.push(() => 'Case sensitive');
    state.infoResponseQueue.push('Cancel');
    await (state.registered.get('stringdoctor.filter.grepPreview') as () => Promise<void>)();
    expect(editor.document.text).toBe('keep\ndrop');
    expect(state.contentProvider).toBeDefined();
    expect(state.codeLensProvider).toBeDefined();
  });

  it('runs pasteLines, splitToLines, and insertLineNumbers', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('a\nb\nc', [sel([0, 1]), sel([1, 1]), sel([2, 1])]);
    state.activeEditor = editor;
    state.clipboardText = '1\n2';
    await (state.registered.get('stringdoctor.cursor.pasteLines') as () => Promise<void>)();
    expect(editor.document.text).toBe('a1\nb2\nc1');

    editor.selections = [sel([0, 0], [2, 1])];
    await (state.registered.get('stringdoctor.cursor.splitToLines') as () => Promise<void>)();
    expect(editor.selections).toHaveLength(3);

    editor.document.text = ':\n:\n:';
    editor.selections = [sel([0, 0]), sel([1, 0]), sel([2, 0])];
    state.inputBoxQueue.push('10', '5', '{n:03}');
    await (state.registered.get('stringdoctor.cursor.insertLineNumbers') as () => Promise<void>)();
    expect(editor.document.text).toBe('010:\n015:\n020:');
  });

  it('runs selectRegexMatches inside selections', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('x1 y22 z3', [sel([0, 0], [0, 9])]);
    state.activeEditor = editor;
    state.inputBoxQueue.push('/\\d+/');
    await (state.registered.get('stringdoctor.cursor.selectRegexMatches') as () => Promise<void>)();
    expect(editor.selections.map((s) => editor.document.getText(s))).toEqual(['1', '22', '3']);
  });

  it('runs splitByRegex inside selections', async () => {
    activate(makeContext() as never);
    const editor = makeEditor('x1 y22 z3', [sel([0, 0], [0, 9])]);
    state.activeEditor = editor;
    state.inputBoxQueue.push('/\\d+/');
    await (state.registered.get('stringdoctor.cursor.splitByRegex') as () => Promise<void>)();
    expect(editor.selections).toHaveLength(3);
    expect(editor.selections.every((s) => s.isEmpty)).toBe(true);
  });
});
