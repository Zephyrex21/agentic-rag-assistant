import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthModal } from '../components/auth/AuthModal';

const auth = vi.hoisted(() => ({ requestOtp: vi.fn(), verifyOtp: vi.fn(), clearAuthError: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ ...auth, authError: null, oauthProviders: {} }) }));
beforeEach(() => { auth.requestOtp.mockReset(); });
afterEach(cleanup);

it.each(['signin', 'signup'] as const)('shows the spam reminder after successful %s code request', async initialMode => {
  auth.requestOtp.mockResolvedValue(undefined);
  render(<AuthModal open onOpenChange={() => {}} initialMode={initialMode} />);
  expect(screen.queryByText("Can't find the email?")).toBeNull();
  fireEvent.change(screen.getByRole('textbox', { name: 'Email address' }), { target: { value: 'person@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: /send code/i }));
  await waitFor(() => {
    expect(screen.getByText("Can't find the email?")).toBeVisible();
    expect(screen.getByText('Spam or Junk')).toBeVisible();
  });
  expect(auth.requestOtp).toHaveBeenCalledWith('person@example.com');
});
