import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConversationsProvider, useConversations } from '../context/ConversationsContext';
import { AuthProvider } from '../context/AuthContext';
import type { StreamCallbacks } from '../lib/api';

// A controllable "server" - lets the test decide exactly when each SSE
// event fires, independent of when the underlying promise resolves. This
// is what makes it possible to reproduce "background verification is still
// running" without a real timer/network.
let capturedCallbacks: StreamCallbacks | null = null;
let resolveStream: (() => void) | null = null;

vi.mock('../lib/api', () => ({
  // ConversationsProvider now reads guestQueriesRemaining from AuthContext
  // (see its onDone handler), which in turn boots from getMe() - mocked
  // here as "signed in, nothing guest-related to report" so these tests
  // (which aren't about the guest limit) aren't affected by it.
  getMe: vi.fn(async () => ({ user: null, guestQueriesRemaining: null, guestQueryLimit: null })),
  listConversations: vi.fn(async () => ({ conversations: [] })),
  createConversation: vi.fn(async () => ({ conversationId: 'c1', title: 'New conversation' })),
  getConversation: vi.fn(async (id: string) => ({ id, title: 'New conversation', createdAt: '', messages: [] })),
  deleteConversation: vi.fn(async () => ({ success: true })),
  applyRevision: vi.fn(async () => ({})),
  sendMessageStream: vi.fn((_conversationId: string, _question: string, _documentIds: string[] | undefined, callbacks: StreamCallbacks) => {
    capturedCallbacks = callbacks;
    // The promise deliberately does NOT resolve until the test explicitly
    // calls resolveStream() - simulating background verification still in
    // flight on the same connection after `done` has already fired.
    return new Promise<void>((resolve) => {
      resolveStream = resolve;
    });
  }),
}));

function TestHarness() {
  const { activeConversationId, activeConversation, sendError, sending, createConversation, selectConversation, sendMessage } = useConversations();
  return (
    <div>
      <button onClick={() => createConversation()}>create</button>
      <button onClick={() => selectConversation('c1')}>select</button>
      <button onClick={() => selectConversation('c2')}>select other</button>
      <span data-testid="thread-id">{activeConversation?.id ?? 'none'}</span>
      <span data-testid="send-error">{sendError ?? ''}</span>
      <button onClick={() => sendMessage('What is this about?')} disabled={sending}>
        send
      </button>
      <span data-testid="sending-state">{sending ? 'sending' : 'idle'}</span>
      <span data-testid="active-id">{activeConversationId ?? 'none'}</span>
    </div>
  );
}

// ConversationsProvider reads useAuth() (for guestQueriesRemaining) - see
// its own file - so it must be rendered inside an AuthProvider now, same as
// it is for real in App.tsx.
function renderWithProviders(children: React.ReactNode) {
  return render(<AuthProvider><ConversationsProvider>{children}</ConversationsProvider></AuthProvider>);
}

describe('ConversationsContext - sending unblocks at done, not at stream close', () => {
  it('clears `sending` as soon as onDone fires, even while the underlying request is still open for background verification', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestHarness />);

    await user.click(screen.getByText('create'));
    await waitFor(() => expect(screen.getByTestId('active-id')).toHaveTextContent('c1'));

    await user.click(screen.getByText('send'));
    await waitFor(() => expect(screen.getByTestId('sending-state')).toHaveTextContent('sending'));
    expect(screen.getByText('send')).toBeDisabled();

    // Simulate the server sending `done` - the answer is ready - while the
    // SSE connection stays open for background verification behind it.
    act(() => {
      capturedCallbacks?.onDone?.({
        messageId: 'm1',
        answer: 'The answer.',
        sources: [],
        verified: null,
        wasRevised: false,
      });
    });

    // This is the actual regression: sending must clear here, WITHOUT
    // waiting for the sendMessageStream promise to resolve (which in this
    // test never does until resolveStream() is called below, simulating
    // a slow/still-running background verification step).
    await waitFor(() => expect(screen.getByTestId('sending-state')).toHaveTextContent('idle'));
    expect(screen.getByText('send')).not.toBeDisabled();

    // Clean up the still-open mocked stream.
    resolveStream?.();
  });

  it('also clears `sending` on an error that arrives before done', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestHarness />);

    await user.click(screen.getByText('create'));
    await waitFor(() => expect(screen.getByTestId('active-id')).toHaveTextContent('c1'));

    await user.click(screen.getByText('send'));
    await waitFor(() => expect(screen.getByTestId('sending-state')).toHaveTextContent('sending'));

    act(() => {
      capturedCallbacks?.onError?.('Something went wrong.');
    });

    await waitFor(() => expect(screen.getByTestId('sending-state')).toHaveTextContent('idle'));

    resolveStream?.();
  });
});
describe('ConversationsContext - overlapping streams and navigation', () => {
  it('does not let an older verification stream unlock a newer generation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestHarness />);
    await user.click(screen.getByText('create'));
    await waitFor(() => expect(screen.getByTestId('thread-id')).toHaveTextContent('c1'));
    await user.click(screen.getByText('send'));
    const firstCallbacks = capturedCallbacks;
    const firstResolve = resolveStream;
    act(() => firstCallbacks?.onDone?.({ messageId: 'm1', answer: 'First answer', sources: [], verified: null, wasRevised: false }));
    await waitFor(() => expect(screen.getByText('send')).not.toBeDisabled());
    await user.click(screen.getByText('send'));
    const secondCallbacks = capturedCallbacks;
    const secondResolve = resolveStream;
    await act(async () => { firstResolve?.(); });
    expect(screen.getByTestId('sending-state')).toHaveTextContent('sending');
    act(() => secondCallbacks?.onDone?.({ messageId: 'm2', answer: 'Second answer', sources: [], verified: null, wasRevised: false }));
    await act(async () => { secondResolve?.(); });
    expect(screen.getByTestId('sending-state')).toHaveTextContent('idle');
  });

  it('keeps a late error from a previous thread out of the current conversation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TestHarness />);
    await user.click(screen.getByText('create'));
    await waitFor(() => expect(screen.getByTestId('thread-id')).toHaveTextContent('c1'));
    await user.click(screen.getByText('send'));
    const callbacks = capturedCallbacks;
    await user.click(screen.getByText('select other'));
    await waitFor(() => expect(screen.getByTestId('thread-id')).toHaveTextContent('c2'));
    act(() => callbacks?.onError?.('Old thread error'));
    await act(async () => { resolveStream?.(); });
    expect(screen.getByTestId('send-error')).toBeEmptyDOMElement();
    expect(screen.getByTestId('thread-id')).toHaveTextContent('c2');
  });
});
