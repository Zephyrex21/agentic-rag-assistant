import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../context/ThemeContext';
import { KnowledgeOrb } from '../components/hero/KnowledgeOrb';
import { FeaturesSection } from '../components/hero/FeaturesSection';

const motionPreference = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => motionPreference.reduced,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  motionPreference.reduced = false;
});

function renderScene() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  render(<ThemeProvider><KnowledgeOrb /></ThemeProvider>);
}

describe('Interactive homepage', () => {
  it('lets keyboard users select a stage, pause, and advance without canvas support', () => {
    renderScene();
    fireEvent.click(screen.getByRole('button', { name: 'Rank' }));
    expect(screen.getByText(/most relevant passages/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Pause animation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show next step: Verify' }));
    expect(screen.getByRole('button', { name: 'Verify' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Play animation' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Show next step: Search' }));
    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('leaves the stage controls usable with motion disabled', () => {
    motionPreference.reduced = true;
    renderScene();
    expect(screen.queryByRole('button', { name: 'Pause animation' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(screen.getByText(/Check claims/)).toBeVisible();
  });

  it('keeps sample answers and citations together without starting a chat', () => {
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    const enter = vi.fn();
    render(<FeaturesSection onEnter={enter} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hide source' }));
    expect(screen.getByRole('button', { name: 'Show source' })).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByRole('button', { name: /15 people/ }));
    expect(screen.getByText(/only plan/)).toBeVisible();
    expect(screen.getByText(/unlimited seats/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Hybrid retrieval' }));
    expect(screen.getByText(/Reciprocal rank fusion/)).toBeVisible();
    expect(enter).not.toHaveBeenCalled();
  });
});
