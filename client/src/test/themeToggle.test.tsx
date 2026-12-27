import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '../context/ThemeContext';
import { ThemeToggle } from '../components/ThemeToggle';
afterEach(() => {cleanup();localStorage.clear();document.documentElement.classList.remove('dark','theme-switching');vi.unstubAllGlobals();});
it('uses the stored preference and falls back to immediate switching without native transitions', () => {
  localStorage.setItem('rag-assistant-theme','dark');
  render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
  expect(document.documentElement).toHaveClass('dark');
  fireEvent.click(screen.getByRole('button',{name:'Switch to light mode'}));
  expect(document.documentElement).not.toHaveClass('dark');
  expect(localStorage.getItem('rag-assistant-theme')).toBe('light');
});
it('commits one theme per native transition and releases the guard', async () => {
  let finish!: () => void;
  const finished = new Promise<void>(resolve => {finish=resolve;});
  const start = vi.fn((update:()=>void)=>{update();return {ready:Promise.resolve(),finished};});
  const previous = document.startViewTransition;
  Object.defineProperty(document,'startViewTransition',{configurable:true,value:start});
  try {
    localStorage.setItem('rag-assistant-theme','light');
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    fireEvent.click(screen.getByRole('button',{name:'Switch to dark mode'}));
    fireEvent.click(screen.getByRole('button',{name:'Switch to light mode'}));
    expect(start).toHaveBeenCalledTimes(1);
    expect(document.documentElement).toHaveClass('dark','theme-switching');
    await act(async()=>{finish();await finished;});
    expect(document.documentElement).not.toHaveClass('theme-switching');
  } finally {Object.defineProperty(document,'startViewTransition',{configurable:true,value:previous});}
});
