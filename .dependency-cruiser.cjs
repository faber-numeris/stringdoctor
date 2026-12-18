/** Dependency direction: extension -> vscode adapters -> core. No cycles. */
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    { name: 'core-is-pure', severity: 'error', from: { path: '^src/core' }, to: { path: '^src/(vscode|extension)' } },
    { name: 'core-no-vscode-api', severity: 'error', from: { path: '^src/core' }, to: { path: '^vscode$' } },
    { name: 'core-no-extras', severity: 'error', from: { path: '^src/core', pathNot: '^src/core/extras' }, to: { path: '^src/core/extras' } },
    { name: 'adapters-not-extension', severity: 'error', from: { path: '^src/vscode' }, to: { path: '^src/extension' } },
  ],
  options: { tsConfig: { fileName: 'tsconfig.json' }, doNotFollow: { path: 'node_modules' } },
};
