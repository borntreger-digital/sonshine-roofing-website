import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeRootConfig, writeWorkerConfig } from '@cloudflare/build-output-utils';
import { buildFreshWorkersOutput, readWorkersBuildOutput, verifyWorkersPrivateInputs } from './lib/workers-build-output.mjs';

const scratch = await mkdtemp(join(tmpdir(), 'sonshine-workers-output-'));
let checks = 0;
async function check(name, run) {
  const root = join(scratch, String(checks));
  await mkdir(root);
  try { await run(root); checks++; } catch (error) { error.message = `${name}: ${error.message}`; throw error; }
}
const version = root => join(root, '.cloudflare/output/v1');
const worker = root => join(version(root), 'workers/default');
async function fixture(root, { producer = true, source = 'export default { fetch() { return new Response("fixture"); } };' } = {}) {
  await writeRootConfig({ root, buildContext: { isPreview: false, mode: 'production' },
    ...(producer ? { producer: { name: '@cloudflare/vite-plugin', version: '2.0.0-rc.5' } } : {}) });
  await writeWorkerConfig({ root, config: { name: 'fixture', compatibilityDate: '2026-10-23',
    compatibilityFlags: ['nodejs_compat'], env: {}, assets: { runWorkerFirst: true } },
  manifest: { type: 'complete', mainModule: 'index.js', modules: { 'index.js': { type: 'esm' } } } });
  await mkdir(join(worker(root), 'bundle'), { recursive: true });
  await mkdir(join(worker(root), 'assets'), { recursive: true });
  await writeFile(join(worker(root), 'bundle/index.js'), source);
  await writeFile(join(worker(root), 'assets/index.html'), '<!doctype html><title>Fixture</title>');
}

try {
  await check('valid producer output and optional root fields', async root => {
    await fixture(root, { producer: false });
    const { tree } = await readWorkersBuildOutput(root);
    assert.equal(tree.version, 'v1');
    assert.equal(tree.rootConfig.settings, undefined);
    assert.equal(tree.rootConfig.producer, undefined);
    assert.ok((await verifyWorkersPrivateInputs([], root)).scannedFiles >= 4);
  });
  await check('missing and empty output cannot pass a scan', async root => {
    await assert.rejects(verifyWorkersPrivateInputs([], root));
    await mkdir(version(root), { recursive: true });
    await assert.rejects(verifyWorkersPrivateInputs([], root));
  });
  await check('old and mixed versions are rejected without deleting them', async root => {
    const old = join(root, '.cloudflare/output/v0/sentinel');
    await mkdir(join(root, '.cloudflare/output/v0'), { recursive: true });
    await writeFile(old, 'retained-old-output');
    await assert.rejects(readWorkersBuildOutput(root), error => error.code === 'older-version');
    await fixture(root);
    await assert.rejects(readWorkersBuildOutput(root), error => error.code === 'multiple-versions');
    let invoked = false;
    await assert.rejects(buildFreshWorkersOutput(() => { invoked = true; }, root), /Old or mixed/);
    assert.equal(invoked, false);
    assert.equal(await readFile(old, 'utf8'), 'retained-old-output');
  });
  await check('empty entrypoint is not a valid application artifact', async root => {
    await fixture(root, { source: '' });
    await assert.rejects(readWorkersBuildOutput(root), /entrypoint must not be empty/);
  });
  await check('empty assets are rejected', async root => {
    await fixture(root);
    await rm(join(worker(root), 'assets/index.html'));
    await assert.rejects(readWorkersBuildOutput(root), /assets must not be empty/);
  });
  await check('obsolete root schema is rejected', async root => {
    await fixture(root);
    await writeFile(join(version(root), 'config.json'), JSON.stringify({ accountId: 'fixture', buildContext: { isPreview: false } }));
    await assert.rejects(readWorkersBuildOutput(root), error => error.code === 'unknown-fields');
  });
  await check('symlinked content cannot escape the output scan', async root => {
    await fixture(root);
    await writeFile(join(root, 'outside.txt'), 'outside');
    await symlink(join(root, 'outside.txt'), join(worker(root), 'assets/linked.txt'));
    await assert.rejects(verifyWorkersPrivateInputs([], root), /symlink/i);
  });
  await check('secrets in private bundles and assets fail without disclosure', async root => {
    await fixture(root);
    for (const path of ['bundle/private.js', 'assets/client.js']) {
      const file = join(worker(root), path);
      const secret = 'synthetic-private-input';
      await writeFile(file, secret);
      await assert.rejects(verifyWorkersPrivateInputs([secret], root), error => {
        assert.ok(!error.message.includes(secret));
        return /Private build input found/.test(error.message);
      });
      await rm(file);
    }
  });
  await check('a successful command emitting nothing cannot validate stale output', async root => {
    await fixture(root, { source: 'stale-sentinel' });
    await assert.rejects(buildFreshWorkersOutput(async () => {}, root));
    await assert.rejects(readFile(join(worker(root), 'bundle/index.js')), error => error.code === 'ENOENT');
  });
  await check('a fresh build replaces only disposable output and preserves archives', async root => {
    await fixture(root, { source: 'stale-sentinel' });
    const archive = join(root, '.cloudflare/retained/prior-v0');
    await mkdir(join(root, '.cloudflare/retained'), { recursive: true });
    await writeFile(archive, 'sealed-archive');
    await buildFreshWorkersOutput(() => fixture(root), root);
    assert.doesNotMatch(await readFile(join(worker(root), 'bundle/index.js'), 'utf8'), /stale-sentinel/);
    assert.equal(await readFile(archive, 'utf8'), 'sealed-archive');
  });
  console.log(`${checks} Workers output schema, freshness, isolation and private-input checks passed.`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
