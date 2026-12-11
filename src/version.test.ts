// BENCH_VERSION is printed on every generated report, so a score can be
// attributed to the harness that produced it. Release 1.6 shipped with
// package.json at 1.6.0 and this constant still at v1.5: every report from
// that tag names the wrong harness. The two are bumped by hand, so this ties
// them together.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BENCH_VERSION } from './version.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('BENCH_VERSION matches the major.minor of package.json and package-lock.json', () => {
  const read = (file: string) => (JSON.parse(readFileSync(join(ROOT, file), 'utf8')) as { version: string }).version;
  assert.match(BENCH_VERSION, /^v\d+\.\d+$/);
  for (const file of ['package.json', 'package-lock.json']) {
    const version = read(file);
    assert.ok(
      version === BENCH_VERSION.slice(1) || version.startsWith(`${BENCH_VERSION.slice(1)}.`),
      `${file} is at ${version} but src/version.ts says ${BENCH_VERSION}: bump both together`,
    );
  }
});
