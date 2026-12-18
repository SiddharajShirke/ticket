// CI check: (1) contracts/VERSION equals the OpenAPI info.version,
// (2) the committed client equals a fresh generation.
// Optional: pass a contracts folder to check a copy, e.g. node scripts/check-client.mjs path/to/contracts
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { generate, openapiVersion, contractVersion, OUTPUT, DEFAULT_CONTRACTS } from './client-gen.mjs';

const dir = process.argv[2] ? resolve(process.argv[2]) : DEFAULT_CONTRACTS;
const problems = [];

const fileVersion = contractVersion(dir);
const specVersion = openapiVersion(dir);
if (fileVersion !== specVersion) {
  problems.push(`Version mismatch: contracts/VERSION is "${fileVersion}" but the OpenAPI file says "${specVersion}".`);
}

if (!existsSync(OUTPUT)) {
  problems.push(`Generated client is missing: ${OUTPUT}. Run: npm run gen:api`);
} else {
  const committed = readFileSync(OUTPUT, 'utf8').replace(/\r\n/g, '\n');
  const fresh = await generate(dir);
  if (committed !== fresh) {
    problems.push('Generated client differs from the contract. Run: npm run gen:api, then commit the result.');
  }
}

if (problems.length) {
  for (const p of problems) console.error('FAIL:', p);
  process.exit(1);
}
console.log(`OK: client matches contract (version ${fileVersion}).`);
