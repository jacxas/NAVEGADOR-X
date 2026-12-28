export type GameStatus = 'ready' | 'playing' | 'paused' | 'game-over';

export interface GameManifest {
  id: string;
  version: string;
  title: string;
  description: string;
  entry: string;
  genre: string;
  tags: string[];
  capabilities: string[];
  offline: boolean;
}

export const GAME_CATALOG: readonly GameManifest[] = Object.freeze([
  Object.freeze({
    id: 'nexus-defender',
    version: '1.0.0',
    title: 'NEXUS DEFENDER',
    description: 'Defiende el núcleo NEXUS de oleadas hostiles. Arcade 2D original, local y sin conexión.',
    entry: 'nexus-defender',
    genre: 'Arcade / Shoot’em up',
    tags: ['acción', 'espacial', 'offline'],
    capabilities: [],
    offline: true,
  }),
]);

export interface GameStateMessage {
  source: 'nexus-defender';
  nonce: string;
  type: 'state';
  score: number;
  lives: number;
  status: GameStatus;
}

export function validateGameManifest(value: unknown): value is GameManifest {
  if (!value || typeof value !== 'object') return false;
  const manifest = value as Partial<GameManifest>;
  return typeof manifest.id === 'string' &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(manifest.id) &&
    typeof manifest.version === 'string' &&
    /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.version) &&
    typeof manifest.title === 'string' && manifest.title.trim().length > 0 &&
    typeof manifest.description === 'string' &&
    typeof manifest.entry === 'string' &&
    !manifest.entry.startsWith('/') &&
    !manifest.entry.includes('..') &&
    !/^[a-z][a-z0-9+.-]*:/i.test(manifest.entry) &&
    Array.isArray(manifest.capabilities) && manifest.capabilities.length === 0 &&
    manifest.offline === true;
}

export function parseGameStateMessage(value: unknown, expectedNonce: string): GameStateMessage | null {
  if (!value || typeof value !== 'object' || !expectedNonce) return null;
  const message = value as Partial<GameStateMessage>;
  if (message.source !== 'nexus-defender' || message.nonce !== expectedNonce || message.type !== 'state') return null;
  if (!Number.isSafeInteger(message.score) || (message.score as number) < 0) return null;
  if (!Number.isInteger(message.lives) || (message.lives as number) < 0 || (message.lives as number) > 3) return null;
  if (!['ready', 'playing', 'paused', 'game-over'].includes(message.status || '')) return null;
  return message as GameStateMessage;
}

export function readHighScore(storage: Pick<Storage, 'getItem'>, gameId = 'nexus-defender'): number {
  try {
    const value = Number(storage.getItem(`navx:games:${gameId}:high-score`) || 0);
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function writeHighScore(
  storage: Pick<Storage, 'setItem'>,
  score: number,
  gameId = 'nexus-defender',
): void {
  if (!Number.isSafeInteger(score) || score < 0) return;
  try {
    storage.setItem(`navx:games:${gameId}:high-score`, String(score));
  } catch {
    // Private browsing or storage quotas must not prevent a game from running.
  }
}
