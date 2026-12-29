#!/usr/bin/env node
/**
 * CI checks for Field desk flow catalogs:
 *  1. JSON Schema (Fanny Flow Format 1.0)
 *  2. Portability lint (no Flutter widget-type locators)
 *  3. Manifest freshness (delegates to generate-manifest --check)
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Ajv2020 = require('ajv/dist/2020.js');
const addFormats = require('ajv-formats');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const flowsDir = join(root, 'field-desk');
const schemaPath = join(root, 'vendor', 'schema', '1.0.json');

/** Flutter registered widget-type locator keys — unsupported on web. */
export const DENIED_LOCATOR_KEYS = Object.freeze([
  'type',
  'withinType',
  'scopeType',
]);

const NESTED_FINDER_KEYS = Object.freeze([
  'below',
  'above',
  'leftOf',
  'rightOf',
]);

function collectDeniedLocators(value, path, found) {
  if (value == null || typeof value !== 'object') return found;
  if (Array.isArray(value)) {
    value.forEach((item, i) =>
      collectDeniedLocators(item, `${path}[${i}]`, found),
    );
    return found;
  }
  for (const [key, child] of Object.entries(value)) {
    if (DENIED_LOCATOR_KEYS.includes(key) && child != null) {
      found.push({ path: path ? `${path}.${key}` : key, key, value: child });
    }
  }
  for (const nested of NESTED_FINDER_KEYS) {
    if (value[nested] != null) {
      collectDeniedLocators(
        value[nested],
        path ? `${path}.${nested}` : nested,
        found,
      );
    }
  }
  return found;
}

function lintFlowFile(file, catalog) {
  const issues = [];
  const flows = Array.isArray(catalog.flows) ? catalog.flows : [];
  flows.forEach((flow, fi) => {
    const steps = Array.isArray(flow.steps) ? flow.steps : [];
    steps.forEach((step, si) => {
      const base = `flows[${fi}].steps[${si}]`;
      const stepId = step?.id ?? si;
      const fromParams = collectDeniedLocators(step.params ?? {}, 'params', []);
      for (const hit of fromParams) {
        issues.push({
          file,
          stepId,
          path: `${base}.${hit.path}`,
          key: hit.key,
        });
      }
      const when = step.when ?? {};
      for (const gate of ['visible', 'notVisible']) {
        if (when[gate] != null) {
          for (const hit of collectDeniedLocators(
            when[gate],
            `when.${gate}`,
            [],
          )) {
            issues.push({
              file,
              stepId,
              path: `${base}.${hit.path}`,
              key: hit.key,
            });
          }
        }
      }
      const whileVisible = step.repeat?.whileVisible;
      if (whileVisible != null) {
        for (const hit of collectDeniedLocators(
          whileVisible,
          'repeat.whileVisible',
          [],
        )) {
          issues.push({
            file,
            stepId,
            path: `${base}.${hit.path}`,
            key: hit.key,
          });
        }
      }
    });
  });
  return issues;
}

function validateSchema(files) {
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  const errors = [];

  for (const file of files) {
    const catalog = JSON.parse(readFileSync(join(flowsDir, file), 'utf8'));
    if (!validate(catalog)) {
      for (const err of validate.errors ?? []) {
        errors.push(
          `${file}: ${err.instancePath || '/'} ${err.message ?? 'invalid'}`,
        );
      }
    }
  }
  return errors;
}

function main() {
  const files = readdirSync(flowsDir)
    .filter((name) => name.endsWith('.json') && name !== 'index.json')
    .sort();

  if (files.length === 0) {
    console.error('No flow catalogs found in field-desk/.');
    process.exit(1);
  }

  console.log(`Validating ${files.length} catalogs against Format 1.0…`);
  const schemaErrors = validateSchema(files);
  if (schemaErrors.length) {
    console.error('Schema validation failed:');
    for (const line of schemaErrors) console.error(`  ${line}`);
    process.exit(1);
  }
  console.log('Schema: ok');

  console.log('Portability lint (denied: type, withinType, scopeType)…');
  const portability = [];
  for (const file of files) {
    const catalog = JSON.parse(readFileSync(join(flowsDir, file), 'utf8'));
    portability.push(...lintFlowFile(file, catalog));
  }
  if (portability.length) {
    console.error('Portability lint failed — Flutter widget-type locators:');
    for (const hit of portability) {
      console.error(
        `  ${hit.file} step ${hit.stepId}: ${hit.path} uses "${hit.key}"`,
      );
    }
    console.error(
      'Do not edit flow semantics to silence this; fix locators in a deliberate PR.',
    );
    process.exit(1);
  }
  console.log('Portability: ok');

  console.log('Checking manifest…');
  const check = spawnSync(
    process.execPath,
    [join(root, 'scripts', 'generate-manifest.mjs'), '--check'],
    { stdio: 'inherit' },
  );
  if (check.status !== 0) process.exit(check.status ?? 1);

  console.log('All checks passed.');
}

main();
