import fs from 'node:fs';
import path from 'node:path';
import type { PlatformDatabase } from './types.ts';
import { createInitialSeedDatabase } from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'platform-store.json');

let memoryDb: PlatformDatabase | null = null;
let writeChain: Promise<void> = Promise.resolve();

function ensureLoaded(): PlatformDatabase {
  if (memoryDb) return memoryDb;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as PlatformDatabase;
      if (parsed && Array.isArray(parsed.restaurants) && parsed.counters) {
        memoryDb = parsed;
        return memoryDb;
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  memoryDb = createInitialSeedDatabase();
  persistSync(memoryDb);
  return memoryDb;
}

function persistSync(db: PlatformDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function getDb(): PlatformDatabase {
  return ensureLoaded();
}

export async function mutateDb<T>(
  mutator: (db: PlatformDatabase) => T | Promise<T>,
): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = ensureLoaded();
    result = await mutator(db);
    persistSync(db);
  };
  writeChain = writeChain.then(run, run);
  await writeChain;
  return result;
}
