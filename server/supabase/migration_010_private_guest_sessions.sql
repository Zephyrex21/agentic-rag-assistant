-- Apply before ENABLE_PRIVATE_GUEST_SESSIONS=true.
-- Existing shared guest conversations are retained but not accessible by new guest sessions.
alter table public.conversations add column if not exists guest_key text;
create index if not exists idx_conversations_guest_key on public.conversations(guest_key)
  where user_id is null and guest_key is not null;
