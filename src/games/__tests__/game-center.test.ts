import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GAME_CATALOG,
  parseGameStateMessage,
  readHighScore,
  validateGameManifest,
  writeHighScore,
} from '../game-center';
import { getGameHighScore, saveGameHighScore } from '../saveBroker';

describe('Game Center manifest policy', () => {
  it('accepts the built-in offline NEXUS DEFENDER manifest', () => {
    expect(validateGameManifest(GAME_CATALOG[0])).toBe(true);
  });

  it.each([
    { entry: '../outside.html' },
    { entry: '/absolute.html' },
    { entry: 'https://example.com/game.js' },
    { capabilities: ['filesystem'] },
    { offline: false },
  ])('rejects unsafe manifest changes: %o', (change) => {
    expect(validateGameManifest({ ...GAME_CATALOG[0], ...change })).toBe(false);
  });
});

describe('Game Center message broker', () => {
  const valid = {
    source: 'nexus-defender',
    nonce: 'launch-123',
    type: 'state',
    score: 120,
    lives: 2,
    status: 'playing',
  };

  it('accepts state only from the expected game launch nonce', () => {
    expect(parseGameStateMessage(valid, 'launch-123')).toMatchObject({ score: 120, lives: 2 });
    expect(parseGameStateMessage({ ...valid, nonce: 'other' }, 'launch-123')).toBeNull();
    expect(parseGameStateMessage({ ...valid, source: 'other-game' }, 'launch-123')).toBeNull();
  });

  it('rejects malformed scores, lives and statuses', () => {
    expect(parseGameStateMessage({ ...valid, score: -1 }, 'launch-123')).toBeNull();
    expect(parseGameStateMessage({ ...valid, score: 1.5 }, 'launch-123')).toBeNull();
    expect(parseGameStateMessage({ ...valid, lives: 4 }, 'launch-123')).toBeNull();
    expect(parseGameStateMessage({ ...valid, status: 'connected' }, 'launch-123')).toBeNull();
  });
});

describe('Game Center high-score broker', () => {
  it('persists the best score under a namespaced game key', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    expect(readHighScore(storage)).toBe(0);
    writeHighScore(storage, 450);
    expect(readHighScore(storage)).toBe(450);
    expect(values.has('navx:games:nexus-defender:high-score')).toBe(true);
  });

  it('fails closed when browser storage is unavailable', () => {
    expect(readHighScore({ getItem: () => { throw new Error('blocked'); } })).toBe(0);
    expect(() => writeHighScore({ setItem: () => { throw new Error('blocked'); } }, 100)).not.toThrow();
  });
});

describe('Game Center IndexedDB save broker fallback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it('uses the namespaced host fallback if IndexedDB is unavailable', async () => {
    vi.stubGlobal('indexedDB', undefined);
    window.localStorage.setItem('navx:games:nexus-defender:high-score', '320');
    await expect(getGameHighScore()).resolves.toBe(320);
    await saveGameHighScore(480);
    expect(window.localStorage.getItem('navx:games:nexus-defender:high-score')).toBe('480');
  });
});
