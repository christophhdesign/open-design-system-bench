import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadSystems, resolveDataDirs, paths } from './config.ts';

function writeConfig(dir: string, body: Record<string, unknown>): string {
  const configPath = join(dir, 'systems.config.json');
  writeFileSync(configPath, JSON.stringify(body));
  return configPath;
}

test('resolveDataDirs without dataDir falls back to the package dirs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'odsb-config-'));
  try {
    const configPath = writeConfig(dir, { systems: {} });
    const dirs = resolveDataDirs(configPath);
    assert.equal(dirs.catalogsDir, paths.catalogsDir);
    assert.equal(dirs.tokensDir, paths.tokensDir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('resolveDataDirs resolves a relative dataDir against the config dir', () => {
  const dir = mkdtempSync(join(tmpdir(), 'odsb-config-'));
  try {
    const configPath = writeConfig(dir, { systems: {}, dataDir: 'data' });
    const dirs = resolveDataDirs(configPath);
    assert.equal(dirs.catalogsDir, join(dir, 'data', 'catalogs'));
    assert.equal(dirs.tokensDir, join(dir, 'data', 'tokens'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('resolveDataDirs uses an absolute dataDir as-is', () => {
  const dir = mkdtempSync(join(tmpdir(), 'odsb-config-'));
  const dataDir = mkdtempSync(join(tmpdir(), 'odsb-data-'));
  try {
    mkdirSync(join(dataDir, 'catalogs'), { recursive: true });
    const configPath = writeConfig(dir, { systems: {}, dataDir });
    const dirs = resolveDataDirs(configPath);
    assert.equal(dirs.catalogsDir, join(dataDir, 'catalogs'));
    assert.equal(dirs.tokensDir, join(dataDir, 'tokens'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('loadSystems refuses a malformed extraPackages by name, and accepts a well-formed one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'odsb-config-'));
  const withExtra = (extraPackages: unknown) =>
    writeConfig(dir, {
      systems: {
        acme: {
          root: dir,
          rootEnv: 'ODSB_CONFIG_TEST_UNSET_DIR',
          componentsSrc: 'packages/components/src',
          componentsPkg: '@acme/components',
          foundationsPkg: '@acme/tokens',
          catalogStrategy: 'docgen',
          agentContext: { agentsMd: [] },
          extraPackages,
        },
      },
    });
  try {
    // Each of these used to reach provisioning and die there as a path TypeError.
    const malformed: Array<[unknown, RegExp]> = [
      [['@acme/recipes'], /"acme"\.extraPackages in .*\[0\] is "@acme\/recipes": expected/],
      [[{ pkg: '@acme/recipes' }], /\[0\] is \{"pkg":"@acme\/recipes"\}: expected/],
      ['@acme/recipes', /must be a list/],
      [[{ pkg: '@acme/components', src: 'packages/components/src' }], /already this system's componentsPkg or foundationsPkg/],
      [[{ pkg: '@acme/recipes', src: 'a' }, { pkg: '@acme/recipes', src: 'b' }], /lists "@acme\/recipes" more than once/],
    ];
    for (const [extraPackages, expected] of malformed) {
      assert.throws(() => loadSystems(withExtra(extraPackages)), expected, JSON.stringify(extraPackages));
    }
    const systems = loadSystems(withExtra([{ pkg: '@acme/recipes', src: 'packages/recipes/src' }]));
    assert.deepEqual(systems['acme']!.extraPackages, [{ pkg: '@acme/recipes', src: 'packages/recipes/src' }]);
    assert.equal(loadSystems(withExtra(undefined))['acme']!.extraPackages, undefined, 'the field stays optional');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
