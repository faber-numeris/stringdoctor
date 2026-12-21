// Optional status bar item showing the last StringDoctor action; clicking repeats it.
// Example: controller.showLastAction('Switch case') updates text to '$(wand) Switch case'.
import * as vscode from 'vscode';
import { COMMAND_PREFIX } from './catalog';

const STATUS_BAR_PRIORITY = 100;

export interface StatusBarController {
  readonly updateVisibility: (visible: boolean) => void;
  readonly showLastAction: (title: string) => void;
  readonly dispose: () => void;
}

export function createStatusBar(initiallyVisible: boolean): StatusBarController {
  const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, STATUS_BAR_PRIORITY);
  item.command = `${COMMAND_PREFIX}menu.repeatLast`;
  item.text = '$(wand) StringDoctor';
  item.tooltip = 'Repeat last StringDoctor action';
  if (initiallyVisible) {item.show();}

  return {
    updateVisibility: (visible) => {
      if (visible) {item.show();}
      else {item.hide();}
    },
    showLastAction: (title) => {
      item.text = `$(wand) ${title}`;
    },
    dispose: () => {
      item.dispose();
    },
  };
}
