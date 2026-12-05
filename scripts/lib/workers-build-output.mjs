import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { BUILD_OUTPUT_VERSION, readBuildOutput } from '@cloudflare/build-output-utils';

const expectedVersion = 'v1';

function directory(path, optional = false) {
  let stat;
  try { stat = lstatSync(path); } catch (error) {
    if (optional && error.code === 'ENOENT') return false;
    throw error;
  }
  assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), 'Workers output must use real directories');
  return true;
}

function outputRoot(root) {
  assert.equal(BUILD_OUTPUT_VERSION, expectedVersion, 'Review a new Workers output format before using it');
  const cloudflare = resolve(root, '.cloudflare');
  if (!directory(cloudflare, true)) return join(cloudflare, 'output');
  const output = join(cloudflare, 'output');
  directory(output, true);
  return output;
}

function filesIn(path) {
  directory(path);
  return readdirSync(path).flatMap(name => {
    const file = join(path, name);
    const stat = lstatSync(file);
    assert.ok(!stat.isSymbolicLink(), 'Workers output must not contain symlinks');
    if (stat.isDirectory()) return filesIn(file);
    assert.ok(stat.isFile(), 'Workers output contains a non-file entry');
    return [file];
  });
}

/** Use the producer's schema, then require this application's worker and assets. */
export async function readWorkersBuildOutput(root = process.cwd()) {
  const output = outputRoot(root);
  const tree = await readBuildOutput(resolve(root));
  assert.equal(tree.version, expectedVersion);
  const versionRoot = join(output, expectedVersion);
  const files = filesIn(versionRoot);
  const worker = tree.workers.default;
  assert.ok(worker.bundleDir && worker.assetsDir, 'SonShine requires both a Worker bundle and static assets');
  assert.ok(readFileSync(join(worker.bundleDir, 'index.js')).length, 'Worker entrypoint must not be empty');
  assert.ok(filesIn(worker.assetsDir).some(file => lstatSync(file).size > 0), 'Worker assets must not be empty');
  return { output: dirname(worker.configPath), config: worker.config, versionRoot, files, tree };
}

/** Clear only disposable v1 output before building; never consume old artifacts. */
export async function buildFreshWorkersOutput(build, root = process.cwd()) {
  const output = outputRoot(root);
  if (directory(output, true)) {
    const versions = readdirSync(output).filter(name => /^v\d+$/.test(name));
    assert.ok(versions.every(version => version === expectedVersion),
      'Old or mixed Workers output requires a separate clean build directory; retained artifacts must stay untouched');
    const current = join(output, expectedVersion);
    if (directory(current, true)) {
      filesIn(current); // Refuse indirection before deleting disposable output.
      rmSync(current, { recursive: true });
    }
  }
  await build();
  return readWorkersBuildOutput(root);
}

/** Scan the validated complete output, including private Worker modules. */
export async function verifyWorkersPrivateInputs(privateValues, root = process.cwd()) {
  const { files } = await readWorkersBuildOutput(root);
  const needles = privateValues.filter(value => typeof value === 'string' && value.length >= 8)
    .map(value => Buffer.from(value));
  assert.ok(files.length, 'No Workers output files were scanned');
  for (const file of files) {
    const bytes = readFileSync(file);
    assert.ok(!needles.some(value => bytes.includes(value)),
      'Private build input found in Workers output; do not deploy this artifact');
  }
  return { scannedFiles: files.length };
}
