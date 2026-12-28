import { openIndexedDB } from '../lib/idb';
import { readHighScore, writeHighScore } from './game-center';

const DB_NAME = 'NavegadorX_GameCenter_DB';
const DB_VERSION = 1;
const STORE_NAME = 'game_saves';

interface GameSaveRecord {
  gameId: string;
  gameVersion: string;
  highScore: number;
  updatedAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return openIndexedDB(DB_NAME, DB_VERSION, (db) => {
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.createObjectStore(STORE_NAME, { keyPath: 'gameId' });
    }
  });
}

function localStorageOrNull(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

/** Read the high score from the host-owned, game-namespaced IndexedDB store. */
export async function getGameHighScore(gameId = 'nexus-defender'): Promise<number> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(gameId);
      request.onsuccess = () => {
        const value = (request.result as GameSaveRecord | undefined)?.highScore;
        resolve(Number.isSafeInteger(value) && (value as number) >= 0 ? value as number : 0);
      };
      request.onerror = () => resolve(0);
    });
  } catch {
    const storage = localStorageOrNull();
    return storage ? readHighScore(storage, gameId) : 0;
  }
}

/** Persist only a higher score; the iframe never receives direct storage access. */
export async function saveGameHighScore(
  score: number,
  gameId = 'nexus-defender',
  gameVersion = '1.0.0',
): Promise<void> {
  if (!Number.isSafeInteger(score) || score < 0) return;
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(gameId);
      request.onsuccess = () => {
        const previous = (request.result as GameSaveRecord | undefined)?.highScore ?? 0;
        if (score > previous) {
          store.put({ gameId, gameVersion, highScore: score, updatedAt: Date.now() } satisfies GameSaveRecord);
        }
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('No se pudo guardar el récord.'));
      transaction.onabort = () => reject(transaction.error || new Error('Se canceló el guardado del récord.'));
    });
  } catch {
    const storage = localStorageOrNull();
    if (storage) writeHighScore(storage, score, gameId);
  }
}
