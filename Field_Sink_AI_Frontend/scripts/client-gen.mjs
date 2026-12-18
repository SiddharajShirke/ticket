// Shared helpers for generating and checking the typed API client. Node only, no shell.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

export const ROOT = resolve(import.meta.dirname, '..');
export const DEFAULT_CONTRACTS = resolve(ROOT, 'contracts');
export const OUTPUT = resolve(ROOT, 'src/api/generated/schema.d.ts');

export const HEADER = `/**
 * GENERATED FILE. DO NOT EDIT BY HAND.
 * Source: contracts/openapi/fieldserve.v1.yaml (read-only copy of backend contract C1).
 * Regenerate with: npm run gen:api
 * CI fails if this file differs from a fresh generation.
 */

`;

/** Returns the generated file text for the contract folder. Line endings are always LF. */
export async function generate(contractsDir = DEFAULT_CONTRACTS) {
  const file = resolve(contractsDir, 'openapi/fieldserve.v1.yaml');
  const ast = await openapiTS(pathToFileURL(file));
  return (HEADER + astToString(ast)).replace(/\r\n/g, '\n');
}

/** Reads "version" from the OpenAPI file (info.version) without a YAML dependency. */
export function openapiVersion(contractsDir = DEFAULT_CONTRACTS) {
  const text = readFileSync(resolve(contractsDir, 'openapi/fieldserve.v1.yaml'), 'utf8').replace(/\r\n/g, '\n');
  const info = text.match(/^info:[ \t]*\n((?:[ \t]+.*\n|[ \t]*\n)+)/m);
  const m = info && info[1].match(/^[ \t]+version:\s*["']?([^\s"']+)["']?/m);
  return m ? m[1] : null;
}

export function contractVersion(contractsDir = DEFAULT_CONTRACTS) {
  return readFileSync(resolve(contractsDir, 'VERSION'), 'utf8').trim();
}
