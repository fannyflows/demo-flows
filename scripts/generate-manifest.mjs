#!/usr/bin/env node
/**
 * Build field-desk/index.json from every *.json flow catalog in field-desk/
 * (except index.json itself). Writes sorted entries with id, name, file, sha256.
 *
 * Usage:
 *   node scripts/generate-manifest.mjs          # write manifest
 *   node scripts/generate-manifest.mjs --check  # exit 1 if stale
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'field-desk');
const manifestPath = join(dir, 'index.json');
const check = process.argv.includes('--check');

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function flowMeta(file, buf) {
  const catalog = JSON.parse(buf.toString('utf8'));
  const flows = catalog.flows;
  if (!Array.isArray(flows) || flows.length < 1) {
    throw new Error(`${file}: expected a catalog with at least one flow`);
  }
  const primary = flows[0];
  if (typeof primary?.id !== 'string' || typeof primary?.name !== 'string') {
    throw new Error(`${file}: first flow needs string id and name`);
  }
  return {
    file,
    id: primary.id,
    name: primary.name,
    sha256: sha256(buf),
  };
}

const names = readdirSync(dir)
  .filter((name) => name.endsWith('.json') && name !== 'index.json')
  .sort();

const flows = names.map((name) => {
  const buf = readFileSync(join(dir, name));
  return flowMeta(name, buf);
});

const manifest = {
  demo: 'field-desk',
  format: '1.0',
  generated: 'scripts/generate-manifest.mjs',
  count: flows.length,
  flows,
};

const next = `${JSON.stringify(manifest, null, 2)}\n`;

if (check) {
  let current = '';
  try {
    current = readFileSync(manifestPath, 'utf8');
  } catch {
    console.error('Missing field-desk/index.json. Run: npm run manifest');
    process.exit(1);
  }
  if (current !== next) {
    console.error(
      'field-desk/index.json is out of date. Run: npm run manifest',
    );
    process.exit(1);
  }
  console.log(`Manifest up to date (${flows.length} flows).`);
  process.exit(0);
}

writeFileSync(manifestPath, next);
console.log(`Wrote ${manifestPath} (${flows.length} flows).`);
