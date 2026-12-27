const { getSupabase } = require('./supabaseClient');

const TABLE = 'folders';

function fromDb(row) {
  if (!row) return null;
  return { id: row.id, name: row.name, createdAt: row.created_at, userId: 'user_id' in row ? row.user_id : undefined };
}

/** @param {{ userId?: string | null }} [options] - null for a guest folder,
 *  a real id to own it; omitted only for internal/legacy callers. */
async function create(name, options = {}) {
  const supabase = getSupabase();
  const payload = { name };
  if ('userId' in options) payload.user_id = options.userId;
  const { data, error } = await supabase.from(TABLE).insert(payload).select().single();
  if (error) {
    throw new Error(`folderStore.create failed: ${error.message}`);
  }
  return fromDb(data);
}

/** @param {{ userId?: string | null }} [options] - scopes to one owner
 *  (null = guest pool); omitted only for the rare unscoped/internal case. */
async function list(options = {}) {
  const supabase = getSupabase();
  let query = supabase.from(TABLE).select('*').order('created_at', { ascending: true });
  if ('userId' in options) {
    query = options.userId === null ? query.is('user_id', null) : query.eq('user_id', options.userId);
  }
  const { data, error } = await query;
  if (error) throw new Error(`folderStore.list failed: ${error.message}`);
  return (data || []).map(fromDb);
}

/**
 * Deleting a folder does NOT delete its documents - the migration's
 * `on delete set null` foreign key handles uncategorizing them
 * automatically at the database level, so this is just a plain delete.
 * @param {{ userId?: string | null }} [options] - see list()'s doc comment.
 */
async function remove(folderId, options = {}) {
  const supabase = getSupabase();
  let query = supabase.from(TABLE).delete().eq('id', folderId);
  if ('userId' in options) {
    query = options.userId === null ? query.is('user_id', null) : query.eq('user_id', options.userId);
  }
  const { error } = await query;
  if (error) throw new Error(`folderStore.remove failed: ${error.message}`);
  return true;
}

// A folder assignment must be scoped to the same owner as the document.
async function get(folderId, { userId }) {
  const supabase = getSupabase();
  let query = supabase.from(TABLE).select('*').eq('id', folderId);
  query = userId === null ? query.is('user_id', null) : query.eq('user_id', userId);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`folderStore.get failed: ${error.message}`);
  return fromDb(data);
}

module.exports = { create, list, remove, get };
