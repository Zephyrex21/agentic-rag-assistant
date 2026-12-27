import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ConversationsPanel } from '../components/conversations/ConversationsPanel';
const mocks = vi.hoisted(() => ({selectConversation:vi.fn(),deleteConversation:vi.fn()}));
vi.mock('../context/ConversationsContext', () => ({useConversations: () => ({
  ...mocks, conversations:[{id:'c1',title:'Demo conversation'}], conversationsLoading:false, activeConversationId:'c1',
})}));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('keeps chat selection and destructive controls separate and keyboard reachable', async () => {
  render(<ConversationsPanel />);
  const select = screen.getByRole('button',{name:'Demo conversation',exact:true});
  const remove = screen.getByRole('button',{name:'Delete conversation Demo conversation'});
  expect(select).toHaveAttribute('aria-current','true');
  expect(select.contains(remove)).toBe(false);
  expect(remove.tabIndex).toBe(0);
  fireEvent.click(remove);
  const confirm = screen.getByRole('button',{name:'Confirm delete conversation Demo conversation'});
  expect(confirm).toHaveFocus();
  expect(mocks.selectConversation).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Cancel delete conversation Demo conversation'}));
  await waitFor(() => expect(screen.getByRole('button',{name:'Delete conversation Demo conversation'})).toHaveFocus());
  expect(mocks.deleteConversation).not.toHaveBeenCalled();
  fireEvent.click(select);
  expect(mocks.selectConversation).toHaveBeenCalledWith('c1');
  fireEvent.click(screen.getByRole('button',{name:'Delete conversation Demo conversation'}));
  fireEvent.click(screen.getByRole('button',{name:'Confirm delete conversation Demo conversation'}));
  expect(mocks.deleteConversation).toHaveBeenCalledWith('c1');
});
