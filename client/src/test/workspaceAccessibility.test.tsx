import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppShell } from '../components/layout/AppShell';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('Workspace mobile accessibility', () => {
  it('opens labelled navigation, makes the workspace inert, closes on Escape and restores focus', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches:false, addEventListener:vi.fn(), removeEventListener:vi.fn(),
      addListener:vi.fn(), removeListener:vi.fn(), dispatchEvent:vi.fn(),
    })));
    render(<AppShell sidebar={<button type="button">New conversation</button>} main={<div>Chat workspace</div>} />);
    const open=screen.getByRole('button',{name:'Open menu'});
    expect(screen.getByRole('main',{name:'Document workspace'})).toHaveFocus();
    fireEvent.click(open);
    expect(screen.getByRole('dialog',{name:'Workspace navigation'})).toBeInTheDocument();
    expect(open).toHaveAttribute('aria-expanded','true');
    expect(screen.getByText('Chat workspace').closest('[inert]')).not.toBeNull();
    expect(screen.getByRole('button',{name:'Close menu'})).toHaveFocus();
    fireEvent.keyDown(document.activeElement!,{key:'Escape'});
    expect(open).toHaveAttribute('aria-expanded','false');
    expect(screen.getByText('Chat workspace').closest('[inert]')).toBeNull();
    await waitFor(()=>expect(open).toHaveFocus());
  });
});
