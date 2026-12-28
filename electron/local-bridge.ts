import path from 'node:path';

const BLOCKED_SEGMENTS = new Set(['..']);
const SENSITIVE_NAME = /(^|[._-])(env|pem|key|p12|pfx|keystore|kdbx)([._-]|$)|(^|[-_.])(secret|credential|password|token|private)([-_.]|$)|id_(rsa|dsa|ecdsa|ed25519)/i;
const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.markdown', '.json', '.jsonc', '.ts', '.tsx', '.js', '.jsx',
  '.mjs', '.cjs', '.css', '.scss', '.html', '.htm', '.xml', '.yaml', '.yml',
  '.toml', '.ini', '.log', '.csv', '.sql', '.sh', '.ps1', '.bat', '.cmd',
]);

export interface WorkspaceEntry {
  name: string;
  kind: 'file' | 'directory' | 'blocked';
  size: number | null;
}

export interface WorkspaceGrant {
  id: string;
  name: string;
  rootPath: string;
}

export function isPathInside(rootPath: string, candidatePath: string): boolean {
  const relative = path.relative(path.resolve(rootPath), path.resolve(candidatePath));
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

/** Accepts a workspace-relative path only; rejects traversal and absolute paths. */
export function resolveWorkspaceRelativePath(rootPath: string, relativePath: unknown): string | null {
  if (typeof relativePath !== 'string' || !relativePath.trim() || relativePath.length > 1024) return null;
  if (relativePath.includes('\\0') || path.isAbsolute(relativePath) || /^[a-zA-Z]:/.test(relativePath) || relativePath.startsWith('\\\\\\\\')) {
    return null;
  }

  const segments = relativePath.replace(/\\\\/g, '/').split('/');
  if (segments.some((segment) => !segment || BLOCKED_SEGMENTS.has(segment) || segment === '.' || segment.includes(':') || /[\\u0000-\\u001f]/.test(segment))) return null;

  const candidate = path.resolve(rootPath, ...segments);
  return isPathInside(rootPath, candidate) ? candidate : null;
}

export function isSensitiveWorkspaceFilename(filename: string): boolean {
  // Preserve camelCase boundaries before lowercasing (e.g. serviceAccountKey.json).
  const base = path.basename(filename).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
  return base.startsWith('.env.') || base === '.env' || SENSITIVE_NAME.test(base) || base === '.npmrc' || base === '.netrc' || base === 'credentials';
}

export function isAllowedWorkspaceTextFile(filename: string): boolean {
  return !isSensitiveWorkspaceFilename(filename) && TEXT_EXTENSIONS.has(path.extname(filename).toLowerCase());
}

export function sanitizeWorkspaceEntries(entries: Array<{
  name: string;
  isDirectory: boolean;
  isFile: boolean;
  isSymbolicLink: boolean;
  size: number;
}>): WorkspaceEntry[] {
  return entries.slice(0, 100).map((entry) => {
    if (entry.isSymbolicLink) return { name: entry.name, kind: 'blocked', size: null };
    if (entry.isDirectory) return { name: entry.name, kind: 'directory', size: null };
    if (!entry.isFile || !isAllowedWorkspaceTextFile(entry.name)) {
      return { name: entry.name, kind: 'blocked', size: null };
    }
    return { name: entry.name, kind: 'file', size: entry.size };
  });
}
