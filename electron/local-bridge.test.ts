import { describe, expect, it } from 'vitest';
import path from 'node:path';
import {
  isAllowedWorkspaceTextFile,
  isPathInside,
  resolveWorkspaceRelativePath,
  sanitizeWorkspaceEntries,
} from './local-bridge';

describe('local bridge workspace policy', () => {
  const root = path.resolve('workspace-fixture');

  it('accepts a normal relative file path', () => {
    expect(resolveWorkspaceRelativePath(root, 'src/main.ts')).toBe(path.resolve(root, 'src/main.ts'));
  });

  it.each(['../outside.txt', 'src/../../outside.txt', '/etc/passwd', 'C:\\Users\\private.txt', '', '   '])(
    'rejects unsafe relative paths: %s',
    (candidate) => {
      expect(resolveWorkspaceRelativePath(root, candidate)).toBeNull();
    },
  );

  it('checks path containment by path segments, not string prefix', () => {
    expect(isPathInside(root, path.join(root, 'src', 'main.ts'))).toBe(true);
    expect(isPathInside(root, `${root}-other`)).toBe(false);
  });

  it('allows source text but denies secrets and binary files', () => {
    expect(isAllowedWorkspaceTextFile('src/app.ts')).toBe(true);
    expect(isAllowedWorkspaceTextFile('.env')).toBe(false);
    expect(isAllowedWorkspaceTextFile('.env.production')).toBe(false);
    expect(isAllowedWorkspaceTextFile('api-token.txt')).toBe(false);
    expect(isAllowedWorkspaceTextFile('identity.pem')).toBe(false);
    expect(isAllowedWorkspaceTextFile('serviceAccountKey.json')).toBe(false);
    expect(isAllowedWorkspaceTextFile('api_key.json')).toBe(false);
    expect(isAllowedWorkspaceTextFile('monkey.json')).toBe(true);
    expect(isAllowedWorkspaceTextFile('image.png')).toBe(false);
  });

  it('marks symlinks and non-text files as blocked and caps listings at 100', () => {
    const entries = Array.from({ length: 105 }, (_, index) => ({
      name: `file-${index}.ts`,
      isDirectory: false,
      isFile: true,
      isSymbolicLink: false,
      size: 12,
    }));
    entries.push({
      name: 'linked-folder',
      isDirectory: false,
      isFile: false,
      isSymbolicLink: true,
      size: 0,
    });
    const result = sanitizeWorkspaceEntries(entries);
    expect(result).toHaveLength(100);
    expect(result.every((entry) => entry.kind === 'file')).toBe(true);
  });
});
