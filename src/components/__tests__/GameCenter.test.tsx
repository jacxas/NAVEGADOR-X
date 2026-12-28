import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { GameCenter } from '../GameCenter';

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe('GameCenter', () => {
  it('renders the built-in NEXUS DEFENDER arcade and controls', () => {
    render(<GameCenter />);
    expect(screen.getByRole('heading', { name: 'Game Center' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'NEXUS DEFENDER' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reiniciar/ })).toBeInTheDocument();
    expect(screen.getByText('Récord local')).toBeInTheDocument();
  });

  it('keeps the game frame sandboxed without same-origin or host permissions', () => {
    render(<GameCenter />);
    const frame = screen.getByTitle('NEXUS DEFENDER — juego arcade aislado');
    expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
    expect(frame).not.toHaveAttribute('allow');
    const document = frame.getAttribute('srcdoc') || '';
    expect(document).toContain("default-src 'none'");
    expect(document).toContain("script-src 'unsafe-inline'");
    expect(document).toContain("addEventListener('pointermove'");
    expect(document).toContain("addEventListener('pointerdown'");
    expect(document).toContain("addEventListener('keydown'");
    expect(document).toContain("event.data.type==='nx-launch'");
  });

  it('accepts only the current iframe nonce and restores a persisted high score', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const { unmount } = render(<GameCenter />);
    const frame = screen.getByTitle('NEXUS DEFENDER — juego arcade aislado') as HTMLIFrameElement;
    const document = frame.getAttribute('srcdoc') || '';
    const nonce = document.match(/const NONCE = "([^"]+)"/)?.[1];
    expect(nonce).toBeTruthy();

    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'null',
        source: frame.contentWindow,
        data: { source: 'nexus-defender', nonce: 'wrong-nonce', type: 'state', score: 900, lives: 3, status: 'playing' },
      }));
    });
    expect(screen.getByText('Puntuación').parentElement).toHaveTextContent('0');

    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'null',
        source: frame.contentWindow,
        data: { source: 'nexus-defender', nonce, type: 'state', score: 90, lives: 2, status: 'playing' },
      }));
    });
    await waitFor(() => expect(window.localStorage.getItem('navx:games:nexus-defender:high-score')).toBe('90'));
    unmount();

    render(<GameCenter />);
    await waitFor(() => expect(screen.getByText('90')).toBeInTheDocument());
  });
});
