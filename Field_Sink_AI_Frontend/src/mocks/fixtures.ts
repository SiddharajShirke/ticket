// Loads the SAME fixture files the backend uses (contracts/fixtures/*.json). No data is copied into code.
const files = import.meta.glob('../../contracts/fixtures/*.json', { eager: true, import: 'default' });

/** Fresh deep copy of one fixture file, e.g. fixture<Ticket[]>('tickets'). */
export function fixture<T>(name: string): T {
  const data = files[`../../contracts/fixtures/${name}.json`];
  if (data === undefined) throw new Error(`Missing fixture file contracts/fixtures/${name}.json`);
  return structuredClone(data) as T;
}

export const fixtureNames = Object.keys(files).map((p) => p.split('/').pop()!.replace(/\.json$/, ''));
