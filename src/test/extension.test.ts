// VS Code host integration tests covering activation time, undo atomicity, CRLF, settings, and editor actions.
import * as assert from 'node:assert/strict';
import * as vscode from 'vscode';

const MAX_ACTIVATION_MS = 200; // generous host margin; extension.ts itself takes < 20 ms
const STEP_OVERRIDE = 5;

async function openEditor(content: string, eol: vscode.EndOfLine = vscode.EndOfLine.LF): Promise<vscode.TextEditor> {
  const document = await vscode.workspace.openTextDocument({ content, language: 'plaintext' });
  const editor = await vscode.window.showTextDocument(document);
  if (document.eol !== eol) {
    await editor.edit((builder) => {
      builder.setEndOfLine(eol);
    });
  }
  return editor;
}

suite('StringDoctor Integration', () => {
  test('activates quickly and exposes commands', async () => {
    const extension = vscode.extensions.all.find(
      (ext) => (ext.packageJSON as { name?: string }).name === 'string-doctor',
    );
    assert.ok(extension !== undefined);
    const start = Date.now();
    await extension.activate();
    assert.ok(Date.now() - start < MAX_ACTIVATION_MS);
    const allCommands = await vscode.commands.getCommands(true);
    assert.ok(allCommands.includes('stringdoctor.case.switch'));
    assert.ok(allCommands.includes('stringdoctor.menu.open'));
  });

  test('transforms multiple cursors in one undo step and restores selections', async () => {
    const editor = await openEditor('fooBar bazQux');
    editor.selections = [
      new vscode.Selection(0, 2, 0, 2),
      new vscode.Selection(0, 7, 0, 13),
    ];
    await vscode.commands.executeCommand('stringdoctor.case.toSnake');
    assert.equal(editor.document.getText(), 'foo_bar baz_qux');
    assert.deepEqual(editor.selections.map((s) => editor.document.getText(s)), ['foo_bar', 'baz_qux']);
    await vscode.commands.executeCommand('undo');
    assert.equal(editor.document.getText(), 'fooBar bazQux');
  });

  test('preserves CRLF line endings on sort', async () => {
    const editor = await openEditor('b\r\na\r\n', vscode.EndOfLine.CRLF);
    editor.selections = [new vscode.Selection(0, 0, 0, 0)];
    await vscode.commands.executeCommand('stringdoctor.sort.caseSensitiveAsc');
    assert.equal(editor.document.eol, vscode.EndOfLine.CRLF);
    assert.equal(editor.document.getText(), 'a\r\nb\r\n');
  });

  test('respects settings overrides and repeats last action', async () => {
    const config = vscode.workspace.getConfiguration('stringdoctor');
    await config.update('increment.step', STEP_OVERRIDE, vscode.ConfigurationTarget.Global);
    try {
      const editor = await openEditor('n=10');
      editor.selections = [new vscode.Selection(0, 2, 0, 4)];
      await vscode.commands.executeCommand('stringdoctor.numbers.increment');
      assert.equal(editor.document.getText(), 'n=15');
      await vscode.commands.executeCommand('stringdoctor.menu.repeatLast');
      assert.equal(editor.document.getText(), 'n=20');
    } finally {
      await config.update('increment.step', undefined, vscode.ConfigurationTarget.Global);
    }
  });

  test('supports select all occurrences and CamelHumps navigation', async () => {
    const editor = await openEditor('alphaBeta alphaBeta');
    editor.selections = [new vscode.Selection(0, 1, 0, 1)];
    await vscode.commands.executeCommand('stringdoctor.misc.selectAllOccurrences');
    assert.equal(editor.selections.length, 2);

    editor.selections = [new vscode.Selection(0, 0, 0, 0)];
    await vscode.commands.executeCommand('stringdoctor.misc.extendSelectionCamelHumps');
    assert.equal(editor.document.getText(editor.selections[0]), 'alpha');
    await vscode.commands.executeCommand('stringdoctor.misc.extendSelectionCamelHumps');
    assert.equal(editor.document.getText(editor.selections[0]), 'alphaBeta');
    await vscode.commands.executeCommand('stringdoctor.misc.shrinkSelectionCamelHumps');
    assert.equal(editor.document.getText(editor.selections[0]), 'alpha');
  });

  test('executes built-in recipe, rename fallback, and hover/code-action providers', async () => {
    const recipeEditor = await openEditor('  b \n a \n b ');
    await vscode.commands.executeCommand('stringdoctor.recipes.run.builtin.clean-ids');
    assert.equal(recipeEditor.document.getText(), 'a,b');

    const renameEditor = await openEditor('fooBar');
    renameEditor.selections = [new vscode.Selection(0, 2, 0, 2)];
    await vscode.commands.executeCommand('stringdoctor.case.switchAndRename');
    assert.equal(renameEditor.document.getText(), 'foo-bar');

    const hoverEditor = await openEditor('ts = 1700000000');
    const hovers = await vscode.commands.executeCommand<vscode.Hover[]>(
      'vscode.executeHoverProvider',
      hoverEditor.document.uri,
      new vscode.Position(0, 7),
    );
    assert.ok(hovers.length >= 1);
    const actions = await vscode.commands.executeCommand<vscode.CodeAction[]>(
      'vscode.executeCodeActionProvider',
      hoverEditor.document.uri,
      new vscode.Range(0, 7, 0, 7),
    );
    assert.ok(actions.some((action) => action.title.includes('Replace with decoded')));
  });

  test('executes Phase 3 extras commands (Go struct converter and multi-cursor UUID generator)', async () => {
    const goEditor = await openEditor('{"user_id":1}');
    await vscode.commands.executeCommand('stringdoctor.convert.jsonToGo');
    assert.ok(goEditor.document.getText().includes('type Root struct'));

    const uuidEditor = await openEditor('\n');
    uuidEditor.selections = [new vscode.Selection(0, 0, 0, 0), new vscode.Selection(1, 0, 1, 0)];
    await vscode.commands.executeCommand('stringdoctor.generate.uuidV4');
    const lines = uuidEditor.document.getText().split('\n');
    assert.equal(lines.length, 2);
    assert.notEqual(lines[0], lines[1]);
    assert.match(lines[0] ?? '', /^[0-9a-f-]{36}$/);
  });
});
