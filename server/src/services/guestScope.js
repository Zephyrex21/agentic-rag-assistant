// Only explicitly approved ownerless documents are visible in private guest mode.
function guestDemoIds() {
  if (process.env.ENABLE_PRIVATE_GUEST_SESSIONS !== 'true') return null;
  return new Set((process.env.GUEST_DEMO_DOCUMENT_IDS || '').split(',').map(s=>s.trim()).filter(Boolean));
}
function restrictGuestScope(documentIds, userId) {
  const demo = userId ? null : guestDemoIds();
  if (!demo) return documentIds;
  return Array.isArray(documentIds) && documentIds.length ? documentIds.filter(id=>demo.has(id)) : [...demo];
}
module.exports = {guestDemoIds, restrictGuestScope};
