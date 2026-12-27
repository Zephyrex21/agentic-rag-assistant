import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import type { ReactNode } from 'react';

const runtime = vi.hoisted(() => ({ mount: vi.fn() }));
vi.mock('../WorkspaceRuntime', () => ({
  default: ({ active, onGoHome, children }: { active: boolean; onGoHome: () => void; children: ReactNode }) => {
    runtime.mount();
    return active ? <button onClick={onGoHome}>Back home</button> : children;
  },
}));
vi.mock('../components/hero/Hero', () => ({
  Hero: ({ onEnter }: { onEnter: () => void }) => <button onClick={onEnter}>Open workspace</button>,
}));

beforeEach(() => { sessionStorage.clear(); runtime.mount.mockClear(); });
afterEach(() => { cleanup(); sessionStorage.clear(); window.history.replaceState(null, '', '/'); });

it('does not initialize the account or workspace runtime on the public landing page', async () => {
  render(<App />);
  expect(screen.getByRole('button', { name: 'Open workspace' })).toBeVisible();
  expect(runtime.mount).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Open workspace' }));
  expect(await screen.findByRole('button', { name: 'Back home' })).toBeVisible();
  expect(runtime.mount).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Back home' }));
  expect(await screen.findByRole('button', { name: 'Open workspace' })).toBeVisible();
});
it('still initializes the runtime on an OAuth callback to the landing page', async () => {
  window.history.replaceState(null, '', '/#oauth_error=cancelled');
  render(<App />);
  expect(await screen.findByRole('button', { name: 'Open workspace' })).toBeVisible();
  expect(runtime.mount).toHaveBeenCalled();
});
