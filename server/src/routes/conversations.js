const { guardInput, contextViolation, outputViolation, REFUSAL } = require('../services/guardrails');
const { createHash } = require('crypto');
const express = require('express');

const conversationStore = require('../db/conversationStore');
const rag = require('../services/rag');
const { parseIntEnv } = require('../utils/envConfig');
const { routeError, describeError } = require('../utils/userFacingError');
const { validateQueryInput } = require('../middleware/requestSecurity');
const { queryAdmission } = require('../middleware/queryAdmission');
const { enforceGuestQueryLimit } = require('../middleware/guestQueryLimit');

const router = express.Router();

const HISTORY_TURNS = parseIntEnv('CONVERSATION_HISTORY_TURNS', 6, { min: 0 });

function errorResponse(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function titleFromQuestion(question) {
  const trimmed = question.trim();
  return trimmed.length > 60 ? `${trimmed.slice(0, 60)}...` : trimmed;
}

function writeSseEvent(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

// See routes/documents.js's ownerId() for the same convention.
function ownerId(req) {
  return req.user?.id ?? null;
}
function ownership(req) {
  const options = { userId: ownerId(req) };
  if (!req.user && process.env.ENABLE_PRIVATE_GUEST_SESSIONS === 'true') {
    options.guestKey = createHash('sha256').update(req.guestId).digest('hex');
  }
  return options;
}
router.use((req, res, next) => {
  if (!req.user && process.env.ENABLE_PRIVATE_GUEST_SESSIONS === 'true' &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.guestId || '')) {
    return errorResponse(res, 400, 'GUEST_SESSION_REQUIRED', 'A secure guest session or sign-in is required.');
  }
  next();
});

// POST /api/conversations - start a new conversation thread
router.post('/', async (req, res) => {
  try {
    const conversation = await conversationStore.createConversation('New conversation', ownership(req));
    res.status(201).json({ conversationId: conversation.id, title: conversation.title });
  } catch (err) {
    console.error('[conversations] create failed:', err.message);
    errorResponse(res, ...routeError(err, 'CREATE_FAILED', "Couldn't start a new conversation. Please try again."));
  }
});

// GET /api/conversations - list all threads (most recently active first)
// Optional ?limit=&offset= opt into pagination - both omitted (the
// default) returns every conversation, unchanged from before this existed.
// Always scoped to the requester's own account (or the shared guest pool).
router.get('/', async (req, res) => {
  try {
    const options = ownership(req);
    let limit;
    if (req.query.limit !== undefined) {
      limit = parseInt(req.query.limit, 10);
      if (!Number.isFinite(limit) || limit <= 0) {
        return errorResponse(res, 400, 'INVALID_LIMIT', '"limit" must be a positive integer.');
      }
      options.limit = limit;
      const offset = req.query.offset !== undefined ? parseInt(req.query.offset, 10) : 0;
      if (!Number.isFinite(offset) || offset < 0) {
        return errorResponse(res, 400, 'INVALID_OFFSET', '"offset" must be a non-negative integer.');
      }
      options.offset = offset;
    }

    const conversations = await conversationStore.listConversations(options);
    res.json({
      conversations: conversations.map((c) => ({ id: c.id, title: c.title, updatedAt: c.updatedAt })),
      ...(limit !== undefined ? { hasMore: conversations.length === limit } : {}),
    });
  } catch (err) {
    console.error('[conversations] list failed:', err.message);
    errorResponse(res, ...routeError(err, 'LIST_FAILED', "Couldn't load your conversations. Please try again."));
  }
});

// GET /api/conversations/:id - full thread with all messages
router.get('/:id', async (req, res) => {
  try {
    const conversation = await conversationStore.getConversation(req.params.id, ownership(req));
    if (!conversation) return errorResponse(res, 404, 'CONVERSATION_NOT_FOUND', 'No conversation with that ID.');
    res.json(conversation);
  } catch (err) {
    console.error('[conversations] get failed:', err.message);
    errorResponse(res, ...routeError(err, 'GET_FAILED', "Couldn't open that conversation. Please try again."));
  }
});

// POST /api/conversations/:id/messages - ask a question within this thread.
// Streams the answer via Server-Sent Events. Validation errors (missing
// question, unknown conversation) still happen as plain JSON responses
// BEFORE we commit to streaming - only once we're actually generating does
// the response switch into SSE mode.
router.post('/:id/messages', validateQueryInput, guardInput, queryAdmission.reserve, queryAdmission.run(async (req, res) => {
  const { question, documentIds } = req.body || {};
  const conversationId = req.params.id;
  const userId = ownerId(req);

  let conversation;
  try {
    // Scoped by owner - a conversation belonging to someone else (or the
    // guest pool, if this request is logged in) resolves as not-found
    // rather than letting a guessed/leaked ID be posted into.
    conversation = await conversationStore.getConversation(conversationId, ownership(req));
  } catch (err) {
    console.error('[conversations] lookup failed:', err.message);
    return errorResponse(res, ...routeError(err, 'MESSAGE_FAILED', "Couldn't send that message. Please try again."));
  }
  if (!conversation) return errorResponse(res, 404, 'CONVERSATION_NOT_FOUND', 'No conversation with that ID.');
  // The owner-scoped lookup already includes the thread history. Refuse
  // contextual attacks before debiting guest quota, writing messages or
  // starting any model work. No additional database read is introduced.
  if (contextViolation(question, conversation.messages || [])) {
    return errorResponse(res, 400, 'CONTENT_NOT_ALLOWED', REFUSAL);
  }
  if (res.destroyed) return;
  let admitted = false;
  enforceGuestQueryLimit(req, res, () => { admitted = true; });
  if (!admitted) return;

  // From here on, the response is SSE - errors get sent as an `error` event
  // instead of an HTTP error status, since headers are already committed.
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'private, no-store, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Connection', 'keep-alive');
  // Without this, Node can buffer small/infrequent writes (Nagle's algorithm)
  // instead of flushing them immediately - see query.js for the full story.
  req.socket.setNoDelay(true);
  res.flushHeaders?.();
  res.write(': connected\n\n');

  let clientDisconnected = false;
  res.on('close', () => {
    clientDisconnected = true;
  });

  try {
    const recentMessages = await conversationStore.getRecentMessages(conversationId, HISTORY_TURNS);
    const history = recentMessages.map((m) => ({ role: m.role, content: m.content }));

    await conversationStore.addMessage(conversationId, { role: 'user', content: question });

    let assistantMessage = null;

    for await (const event of rag.retrieveAndAnswerStream(question, { documentIds, history, isCancelled: () => clientDisconnected, userId })) {
      if (clientDisconnected) break; // stop doing work if nobody's listening anymore

      if (event.type === 'sources') {
        writeSseEvent(res, 'sources', { sources: event.sources });
      } else if (event.type === 'chunk') {
        writeSseEvent(res, 'chunk', { text: event.text });
      } else if (event.type === 'no_info') {
        assistantMessage = await conversationStore.addMessage(conversationId, {
          role: 'assistant',
          content: event.answer,
          sources: [],
          verified: true,
          wasRevised: false,
          pipelineTrace: event.trace ?? null,
        });
        writeSseEvent(res, 'chunk', { text: event.answer });
        writeSseEvent(res, 'done', {
          messageId: assistantMessage.id,
          answer: event.answer,
          sources: [],
          verified: true,
          wasRevised: false,
          trace: event.trace ?? null,
          guestQueriesRemaining: req.guestQueriesRemaining ?? null,
        });
      } else if (event.type === 'done') {
        // The first answer is final right now - persist and send it
        // immediately, rather than waiting on the background verification
        // steps below, which may still be in flight on this connection.
        assistantMessage = await conversationStore.addMessage(conversationId, {
          role: 'assistant',
          content: event.answer,
          sources: event.sources,
          verified: event.verified, // null when verification is pending - see rag.js
          wasRevised: false,
          pipelineTrace: event.trace ?? null,
        });

        if (conversation.title === 'New conversation' && conversation.messages.length === 0) {
          await conversationStore.updateTitle(conversationId, titleFromQuestion(question));
        }

        writeSseEvent(res, 'done', {
          messageId: assistantMessage.id,
          answer: event.answer,
          sources: event.sources,
          verified: event.verified,
          wasRevised: false,
          trace: event.trace ?? null,
          guestQueriesRemaining: req.guestQueriesRemaining ?? null,
        });
      } else if (event.type === 'verified') {
        // Background verification completed - update the already-persisted
        // message's verified flag/trace. The visible content never changes.
        if (assistantMessage) {
          await conversationStore.updateMessage(assistantMessage.id, { verified: event.verified === true, pipelineTrace: event.trace ?? null });
        }
        writeSseEvent(res, 'verified', {
          messageId: assistantMessage?.id,
          verified: event.verified,
          trace: event.trace ?? null,
        });
      } else if (event.type === 'revision_available') {
        // Background verification found a problem and generated a
        // corrected answer - offered as a suggestion tied to the
        // already-persisted message, never applied automatically. Nothing
        // is written to the DB here; PATCH /:id/messages/:messageId/revision
        // applies it only if/when the person accepts it.
        writeSseEvent(res, 'revision_available', {
          messageId: assistantMessage?.id,
          suggestedAnswer: event.suggestedAnswer,
          suggestedSources: event.suggestedSources,
          suggestedVerified: event.suggestedVerified,
          issue: event.issue,
          trace: event.trace ?? null,
        });
      }
    }

    if (!clientDisconnected) res.end();
  } catch (err) {
    console.error('[conversations] message stream failed:', err.message);
    if (!clientDisconnected) {
      const friendly = describeError(err, { code: 'ANSWER_FAILED', message: 'Something went wrong while answering. Please try again.' });
      writeSseEvent(res, 'error', { message: friendly.message, code: friendly.code });
      res.end();
    }
  }
}));

// PATCH /api/conversations/:id/messages/:messageId/revision - accept a
// previously-suggested revision (from a `revision_available` SSE event) as
// the message's new content. The suggested content itself lives only in
// the client's memory until this point (see rag.js's retrieveAndAnswerStream
// doc comment on why a revision is never auto-applied) - this is the one
// moment it's written back.
router.patch('/:id/messages/:messageId/revision', async (req, res) => {
  const { content, sources, verified } = req.body || {};
  if (!content || typeof content !== 'string' || !content.trim()) {
    return errorResponse(res, 400, 'MISSING_CONTENT', 'Request body must include a non-empty "content" string.');
  }

  if (outputViolation(content)) return errorResponse(res, 400, 'CONTENT_NOT_ALLOWED', REFUSAL);

  try {
    const conversation = await conversationStore.getConversation(req.params.id, ownership(req));
    if (!conversation) return errorResponse(res, 404, 'CONVERSATION_NOT_FOUND', 'No conversation with that ID.');

    if (!conversation.messages.some(m => m.id === req.params.messageId && m.role === 'assistant')) {
      return errorResponse(res, 404, 'MESSAGE_NOT_FOUND', 'No assistant message with that ID in this conversation.');
    }
    const updated = await conversationStore.updateMessage(req.params.messageId, {
      content,
      sources: Array.isArray(sources) ? sources : [],
      verified: null, // Client-supplied revision text has not been independently verified.
      wasRevised: true,
    });
    if (!updated) return errorResponse(res, 404, 'MESSAGE_NOT_FOUND', 'No message with that ID.');

    res.json(updated);
  } catch (err) {
    console.error('[conversations] apply revision failed:', err.message);
    errorResponse(res, ...routeError(err, 'APPLY_REVISION_FAILED', "Couldn't apply that revision. Please try again."));
  }
});

// DELETE /api/conversations/:id
router.delete('/:id', async (req, res) => {
  try {
    const conversation = await conversationStore.getConversation(req.params.id, ownership(req));
    if (!conversation) return errorResponse(res, 404, 'CONVERSATION_NOT_FOUND', 'No conversation with that ID.');
    await conversationStore.deleteConversation(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('[conversations] delete failed:', err.message);
    errorResponse(res, ...routeError(err, 'DELETE_FAILED', "Couldn't delete that conversation. Please try again."));
  }
});

module.exports = router;

