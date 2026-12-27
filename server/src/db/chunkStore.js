const { getSupabase } = require('./supabaseClient');

const TABLE = 'chunks';

/**
 * Bulk-inserts chunk rows for a document. Uses the SAME id format as the
 * Pinecone vectors (`${documentId}_chunk_${chunkIndex}`) so RRF fusion in
 * rag.js can match a chunk across both retrieval methods trivially.
 * Each chunk's `userId` (null for guest) is denormalized onto the row so
 * keyword search can filter by owner directly, without a join, on every
 * query - the same reasoning this table already applies to filename/section.
 */
async function insertChunks(chunks) {
  if (chunks.length === 0) return;
  const supabase = getSupabase();
  const { error } = await supabase.from(TABLE).insert(
    chunks.map((c) => ({
      id: c.id,
      document_id: c.documentId,
      filename: c.filename,
      chunk_index: c.chunkIndex,
      section: c.section,
      text: c.text,
      user_id: c.userId ?? null,
    }))
  );
  if (error) {
    throw new Error(`chunkStore.insertChunks failed: ${error.message}`);
  }
}

async function deleteByDocumentId(documentId) {
  const supabase = getSupabase();
  const { error } = await supabase.from(TABLE).delete().eq('document_id', documentId);
  if (error) throw new Error(`chunkStore.deleteByDocumentId failed: ${error.message}`);
}

// Only return chunks belonging to the already-authorized document AND owner.
// Fetch one extra row for an exact hasMore flag without a count query.
async function listDocumentChunks(documentId, { userId, offset, limit }) {
  if (userId === undefined) throw new Error('Owner scope required');
  const supabase = getSupabase();
  let query = supabase.from(TABLE).select('chunk_index,section,text').eq('document_id', documentId);
  query = userId === null ? query.is('user_id', null) : query.eq('user_id', userId);
  const { data, error } = await query.order('chunk_index', { ascending: true }).range(offset, offset + limit);
  if (error) throw new Error('chunkStore.listDocumentChunks failed');
  const rows = data || [];
  return {
    chunks: rows.slice(0, limit).map(row => ({ chunkIndex: row.chunk_index, section: row.section, text: row.text })),
    hasMore: rows.length > limit,
  };
}

module.exports = { insertChunks, deleteByDocumentId, listDocumentChunks };
