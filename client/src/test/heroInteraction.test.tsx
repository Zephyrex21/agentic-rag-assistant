import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../context/ThemeContext';
import { Hero } from '../components/hero/Hero';
import { KnowledgeOrb } from '../components/hero/KnowledgeOrb';
import { CapabilitiesSection } from '../components/hero/CapabilitiesSection';
import { FeaturesSection } from '../components/hero/FeaturesSection';

const motionPreference = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => motionPreference.reduced,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  motionPreference.reduced = false;
});

function renderScene() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  render(<ThemeProvider><KnowledgeOrb /></ThemeProvider>);
}

describe('Interactive homepage', () => {
  it('displays the new product identity without the old Signal branding', () => {
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<ThemeProvider><Hero onEnter={() => {}} /></ThemeProvider>);
    expect(screen.getByRole('link', { name: 'Agentic Knowledge Engine home' })).toBeVisible();
    expect(screen.getAllByText('Agentic Knowledge Engine')).toHaveLength(2);
    expect(screen.queryByText('Signal')).toBeNull();
  });
  it('rotates all seven headline words while keeping a stable accessible heading', () => {
    vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const { container } = render(<ThemeProvider><Hero onEnter={() => {}} /></ThemeProvider>);
    for (const word of ['decisions', 'insights', 'answers', 'clarity', 'evidence', 'knowledge', 'action', 'decisions']) {
      expect(container.querySelector('.hero-gradient-text')).toHaveTextContent(word + '.');
      expect(screen.getByRole('heading', { name: 'From documents to decisions.' })).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(2800));
    }
  });
  it('lets users select and advance stages without canvas support', () => {
    renderScene();
    fireEvent.click(screen.getByRole('button', { name: 'Rank' }));
    expect(screen.getByText(/most relevant passages/)).toBeVisible();
    for (const title of ['Compare', 'Synthesize', 'Verify']) {
      fireEvent.click(screen.getByRole('button', { name: `Show next step: ${title}` }));
      expect(screen.getByRole('button', { name: title })).toHaveAttribute('aria-pressed', 'true');
    }
    expect(screen.getByRole('button', { name: 'Verify' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: /pause|play animation/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show next step: Search' }));
    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('loops through all five stages automatically and returns to search', () => {
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    renderScene();
    for (const name of ['Rank', 'Compare', 'Synthesize', 'Verify', 'Search']) {
      act(() => vi.advanceTimersByTime(4600));
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
    }
  });

  it('leaves the stage controls usable with motion disabled', () => {
    motionPreference.reduced = true;
    vi.useFakeTimers();
    renderScene();
    act(() => vi.advanceTimersByTime(13800));
    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Pause animation' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(screen.getByText(/Check claims/)).toBeVisible();
  });

  it('showcases advanced techniques and lets visitors explore illustrative trace stages without API calls', () => {
    const enter = vi.fn();
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    render(<CapabilitiesSection onEnter={enter} />);
    expect(screen.getByRole('heading', { name: /More than a RAG chatbot/ })).toBeVisible();
    expect(screen.getByText('Illustrative trace')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Full pipeline observability' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Retrieve' }));
    expect(screen.getByRole('heading', { name: 'Retrieval and rank fusion' })).toBeVisible();
    expect(screen.getByText('Vector hits')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Plan' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(screen.getByText('Example verdict')).toBeVisible();
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Explore the workspace' }));
    expect(enter).toHaveBeenCalledOnce();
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

