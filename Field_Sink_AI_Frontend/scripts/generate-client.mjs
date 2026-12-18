// Regenerates src/api/generated/schema.d.ts from contracts/openapi/fieldserve.v1.yaml.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { generate, OUTPUT } from './client-gen.mjs';

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, await generate());
console.log('Generated', OUTPUT);
