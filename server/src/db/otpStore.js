const supabaseClient = require('./supabaseClient');

const TABLE = 'otp_codes';

function fromDb(row) {
  if (!row) return null;
  return {
    email: row.email,
    codeHash: row.code_hash,
    expiresAt: row.expires_at,
    attempts: row.attempts,
    createdAt: row.created_at,
  };
}

/**
 * Replaces any existing pending code for this email with a new one
 * (upsert on the `email` primary key - see migration_008) and resets
 * `attempts` back to 0. There's never a reason to keep an old code alive
 * once a new one has been requested/sent - the old one would just be a
 * second valid code sitting around, extending the window past what
 * OTP_EXPIRY_MS actually promises.
 */
async function upsert({ email, codeHash, expiresAt }) {
  const supabase = supabaseClient.getSupabase();
  const { error } = await supabase.from(TABLE).upsert(
    {
      email: email.toLowerCase().trim(),
      code_hash: codeHash,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
      attempts: 0,
    },
    { onConflict: 'email' }
  );
  if (error) throw new Error(`otpStore.upsert failed: ${error.message}`);
}

async function findByEmail(email) {
  const supabase = supabaseClient.getSupabase();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('email', email.toLowerCase().trim())
    .maybeSingle();
  if (error) throw new Error(`otpStore.findByEmail failed: ${error.message}`);
  return fromDb(data);
}

/** Bumps the attempt counter after a wrong code - returns the NEW count, so
 * the caller can compare it against the max in one round trip instead of a
 * separate read-after-write. */
async function incrementAttempts(email, expected) {
  const current = expected || await findByEmail(email);
  if (!current) return null;
  const nextAttempts = current.attempts + 1;
  const { data, error } = await supabaseClient.getSupabase().from(TABLE).update({ attempts: nextAttempts })
    .eq('email', email.toLowerCase().trim()).eq('code_hash', current.codeHash)
    .eq('created_at', current.createdAt).eq('attempts', current.attempts)
    .select('attempts').maybeSingle();
  if (error) throw new Error(`otpStore.incrementAttempts failed: ${error.message}`);
  return data?.attempts ?? null;
}

// Conditional deletion prevents stale verifications deleting a newly issued
// code. Returning a row is the atomic single-use proof for successful login.
async function deleteByEmail(email, expected, consume = false) {
  let query = supabaseClient.getSupabase().from(TABLE).delete().eq('email', email.toLowerCase().trim());
  if (expected) query = query.eq('code_hash', expected.codeHash).eq('created_at', expected.createdAt);
  if (consume) query = query.lt('attempts', 5).gt('expires_at', new Date().toISOString());
  const { data, error } = await query.select('email').maybeSingle();
  if (error) throw new Error(`otpStore.deleteByEmail failed: ${error.message}`);
  return Boolean(data);
}

module.exports = { upsert, findByEmail, incrementAttempts, deleteByEmail };

