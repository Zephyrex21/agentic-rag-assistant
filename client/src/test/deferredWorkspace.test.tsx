import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { DocumentsProvider } from '../context/DocumentsContext';
import { ConversationsProvider } from '../context/ConversationsContext';
import { AuthProvider } from '../context/AuthContext';
const mocks = vi.hoisted(() => ({
  listDocuments: vi.fn(async () => ({ documents: [] })),
  listFolders: vi.fn(async () => ({ folders: [] })),
  listConversations: vi.fn(async () => ({ conversations: [] })),
}));
vi.mock('../lib/api', () => ({
  ...mocks, getMe: vi.fn(async () => ({ user: null, guestQueriesRemaining: 2, guestQueryLimit: 2 })),
  createFolder: vi.fn(), ApiError: Error, deleteDocument: vi.fn(), deleteFolder: vi.fn(), getDocumentStatus: vi.fn(),
  moveDocumentToFolder: vi.fn(), uploadDocument: vi.fn(), applyRevision: vi.fn(), createConversation: vi.fn(),
  deleteConversation: vi.fn(), getConversation: vi.fn(), sendMessageStream: vi.fn(),
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function Providers({ enabled }: { enabled: boolean }) {
  return <AuthProvider><DocumentsProvider enabled={enabled}><ConversationsProvider enabled={enabled}><div>Page</div></ConversationsProvider></DocumentsProvider></AuthProvider>;
}
it('defers workspace lists until activated and does not refetch on an unrelated rerender', async () => {
  const view = render(<Providers enabled={false} />);
  expect(mocks.listDocuments).not.toHaveBeenCalled();
  expect(mocks.listFolders).not.toHaveBeenCalled();
  expect(mocks.listConversations).not.toHaveBeenCalled();
  view.rerender(<Providers enabled />);
  await waitFor(() => {
    expect(mocks.listDocuments).toHaveBeenCalledTimes(1);
    expect(mocks.listFolders).toHaveBeenCalledTimes(1);
    expect(mocks.listConversations).toHaveBeenCalledTimes(1);
  });
  view.rerender(<Providers enabled />);
  expect(mocks.listDocuments).toHaveBeenCalledTimes(1);
});
