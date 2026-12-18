// Mocha suite entrypoint compiled to dist/test/suite/index.js for both desktop and web runners.
import { resolve } from 'node:path';
import Mocha from 'mocha';

export async function run(): Promise<void> {
  const mocha = new Mocha({ ui: 'tdd', color: true });
  mocha.addFile(resolve(__dirname, 'extension.test.js'));
  await new Promise<void>((done, fail) => {
    mocha.run((failures) => {
      if (failures > 0) fail(new Error(`${String(failures)} integration test(s) failed.`));
      else done();
    });
  });
}
