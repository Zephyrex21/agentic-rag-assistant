const { guestDemoIds } = require('../services/guestScope');
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { randomUUID } = require('crypto');

const documentStore = require('../db/documentStore');
const folderStore = require('../db/folderStore');
const chunkStore = require('../db/chunkStore');
const { isSupportedFile } = require('../services/textExtraction');
const { deleteByDocumentId } = require('../services/pinecone');
const { routeError } = require('../utils/userFacingError');
const ingestionWorker = require('../workers/ingestionWorker');

const router = express.Router();
router.use((req, res, next) => {
  if (process.env.ENABLE_PRIVATE_GUEST_SESSIONS === 'true' && !req.user && !['GET','HEAD','OPTIONS'].includes(req.method)) {
    return res.status(403).json({error:{code:'SIGN_IN_REQUIRED',message:'Sign in to upload, organize or delete documents. Guest demo documents are read-only.'}});
  }
  next();
});

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safeName = `${randomUUID()}_${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 5, parts: 7, fieldSize: 1024 }, // 20MB cap
  fileFilter: (req, file, cb) => {
    if (!isSupportedFile(file.originalname)) {
      return cb(new Error('UNSUPPORTED_TYPE'));
    }
    cb(null, true);
  },
});

function errorResponse(res, status, code, message, extra) {
  return res.status(status).json({ error: { code, message, ...extra } });
}

// userId is always read the same way across every route below: a logged-in
// person's documents belong to their account (req.user.id); everyone else
// (a guest, or anyone before user accounts existed) shares the same
// user_id IS NULL pool exactly as this app always worked. See
// middleware/userAuth.js for how req.user gets set (or stays null).
function ownerId(req) {
  return req.user?.id ?? null;
}

function validFolderId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
}

// POST /api/documents/upload
router.post('/upload', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      if (err.message === 'UNSUPPORTED_TYPE') {
        return errorResponse(res, 400, 'UNSUPPORTED_FILE_TYPE', 'Only .txt, .md, .pdf, and .docx files are supported.');
      }
      if (err.code === 'LIMIT_FILE_SIZE') {
        return errorResponse(res, 400, 'FILE_TOO_LARGE', 'File exceeds the 20MB limit.');
      }
      return errorResponse(res, 400, 'UPLOAD_FAILED', err.message);
    }
    if (!req.file) {
      return errorResponse(res, 400, 'NO_FILE', 'No file was provided in the "file" field.');
    }

    const userId = ownerId(req);

    // Everything from here on can hit Supabase, which can throw (bad creds, network
    // blip, table missing, etc.) - wrapped so a DB error becomes a clean 500 response
    // instead of an unhandled rejection that takes the whole server down.
    try {
      const folderId = req.body.folderId === undefined || req.body.folderId === '' ? null : req.body.folderId;
      if (folderId !== null && !validFolderId(folderId)) {
        fs.unlink(req.file.path, () => {});
        return errorResponse(res, 400, 'INVALID_FOLDER', 'Select a valid folder.');
      }
      if (folderId !== null && !(await folderStore.get(folderId, { userId }))) {
        fs.unlink(req.file.path, () => {});
        return errorResponse(res, 404, 'FOLDER_NOT_FOUND', 'No folder with that ID.');
      }
      const contentHash = crypto.createHash('sha256').update(fs.readFileSync(req.file.path)).digest('hex');

      // Duplicate detection is best-effort and fails OPEN, not closed: if
      // migration_006 hasn't been run yet on someone's Supabase project,
      // findByContentHash throws a "column content_hash does not exist"
      // error - and the upload must still succeed exactly as it did before
      // this feature existed, just without duplicate detection, rather
      // than breaking the entire upload flow over an optional enhancement.
      // Scoped to the same owner - two different accounts uploading the
      // same public PDF are never "duplicates" of each other.
      let existingDuplicate = null;
      try {
        existingDuplicate = await documentStore.findByContentHash(contentHash, { userId });
      } catch (hashErr) {
        console.warn(
          `[documents] duplicate-content check unavailable (${hashErr.message}) - has the relevant migration been run? Proceeding without it.`
        );
      }

      if (existingDuplicate && req.body.allowDuplicate !== 'true') {
        fs.unlink(req.file.path, () => {}); // not processing this upload - clean up the temp file
        return errorResponse(
          res,
          409,
          'DUPLICATE_DOCUMENT',
          `This file looks identical to "${existingDuplicate.filename}", already uploaded on ${new Date(existingDuplicate.uploadedAt).toLocaleDateString()}. Upload it again anyway?`,
          {
            existingDocument: {
              id: existingDuplicate.id,
              filename: existingDuplicate.filename,
              uploadedAt: existingDuplicate.uploadedAt,
            },
          }
        );
      }

      const documentId = randomUUID();
      const doc = {
        id: documentId,
        filename: req.file.originalname,
        status: 'processing',
        chunkCount: 0,
        uploadedAt: new Date().toISOString(),
        error: null,
        // Optional - multer puts non-file form fields on req.body. Empty
        // string/undefined both mean "no folder", not a literal folder id.
        folderId,
        contentHash,
        userId,
      };

      await documentStore.create(doc);

      // Fire-and-forget: async worker updates status as it progresses.
      // Not awaited on purpose - this is what makes upload non-blocking.
      ingestionWorker.processDocument({
        documentId,
        filePath: req.file.path,
        filename: req.file.originalname,
        userId,
      });

      res.status(202).json({ documentId, filename: doc.filename, status: doc.status });
    } catch (dbErr) {
      fs.unlink(req.file.path, () => {});
      console.error('[documents] upload failed:', dbErr.message);
      errorResponse(res, ...routeError(dbErr, 'UPLOAD_FAILED', "Couldn't upload that file. Please try again."));
    }
  });
});

// GET /api/documents/:id/status
router.get('/:id/status', async (req, res) => {
  try {
    const demo = !req.user && guestDemoIds();
    if (demo && !demo.has(req.params.id)) return errorResponse(res,404,'DOCUMENT_NOT_FOUND','No document with that ID.');
    const doc = await documentStore.get(req.params.id, { userId: ownerId(req) });
    if (!doc) return errorResponse(res, 404, 'DOCUMENT_NOT_FOUND', 'No document with that ID.');
    res.json({
      documentId: doc.id,
      status: doc.status,
      chunkCount: doc.chunkCount,
      error: doc.error || undefined,
    });
  } catch (err) {
    console.error('[documents] status check failed:', err.message);
    errorResponse(res, ...routeError(err, 'STATUS_CHECK_FAILED', "Couldn't check that document's status. Please try again."));
  }
});

// GET /api/documents/:id/chunks - read-only evidence preview; no AI calls.
router.get('/:id/chunks', async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const parse = (value, fallback, min, max) => {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
  };
  const limit = parse(req.query.limit, 10, 1, 20);
  const offset = parse(req.query.offset, 0, 0, 100000);
  if (limit === null || offset === null) return errorResponse(res,400,'INVALID_PAGINATION','Use a limit of 1–20 and a non-negative offset up to 100000.');
  try {
    const userId = ownerId(req);
    const demo = !req.user && guestDemoIds();
    if (demo && !demo.has(req.params.id)) return errorResponse(res,404,'DOCUMENT_NOT_FOUND','No document with that ID.');
    const doc = await documentStore.get(req.params.id, { userId });
    if (!doc) return errorResponse(res,404,'DOCUMENT_NOT_FOUND','No document with that ID.');
    if (doc.status !== 'ready') return errorResponse(res,409,'DOCUMENT_NOT_READY','This document is not ready to preview.');
    const page = await chunkStore.listDocumentChunks(doc.id, { userId, offset, limit });
    res.json({ ...page, offset, limit, total: doc.chunkCount });
  } catch (err) {
    console.error('[documents] evidence preview failed:', err.message);
    return errorResponse(res,500,'PREVIEW_FAILED',"Couldn't load indexed passages. Please try again.");
  }
});

// GET /api/documents
// Optional ?folderId=<uuid> filters to one folder; ?folderId=none lists
// only uncategorized documents; omitted entirely lists everything.
// Optional ?limit=&offset= opt into pagination - both omitted (the
// default) returns every matching document, unchanged from before this
// existed. `hasMore` lets the frontend know whether another page exists
// without a separate count query - true whenever exactly `limit` rows
// came back, since that's the only case where a further page might exist.
// Always scoped to the requester's own account (or the shared guest pool)
// - see ownerId() above.
router.get('/', async (req, res) => {
  try {
    const options = { userId: ownerId(req) };
    if (req.query.folderId === 'none') options.folderId = null;
    else if (req.query.folderId) options.folderId = req.query.folderId;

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

    const demo = !req.user && guestDemoIds();
    const documents = (await documentStore.list(options)).filter(d=>!demo || demo.has(d.id));
    res.json({
      documents: documents.map((d) => ({
        id: d.id,
        filename: d.filename,
        status: d.status,
        chunkCount: d.chunkCount,
        uploadedAt: d.uploadedAt,
        folderId: d.folderId ?? null,
      })),
      ...(limit !== undefined ? { hasMore: documents.length === limit } : {}),
    });
  } catch (err) {
    console.error('[documents] list failed:', err.message);
    errorResponse(res, ...routeError(err, 'LIST_FAILED', "Couldn't load your documents. Please try again."));
  }
});

// PATCH /api/documents/:id/folder
// Body: { folderId: string | null } - moves a document into a folder, or
// back to uncategorized if folderId is null.
router.patch('/:id/folder', async (req, res) => {
  try {
    const userId = ownerId(req);
    const doc = await documentStore.get(req.params.id, { userId });
    if (!doc) return errorResponse(res, 404, 'DOCUMENT_NOT_FOUND', 'No document with that ID.');

    if (!req.body || !Object.hasOwn(req.body, 'folderId')) {
      return errorResponse(res, 400, 'INVALID_FOLDER', 'Provide a folder ID or null.');
    }
    const folderId = req.body.folderId;
    if (folderId !== null && !validFolderId(folderId)) return errorResponse(res, 400, 'INVALID_FOLDER', 'Select a valid folder.');
    if (folderId !== null && !(await folderStore.get(folderId, { userId }))) return errorResponse(res, 404, 'FOLDER_NOT_FOUND', 'No folder with that ID.');
    const updated = await documentStore.moveToFolder(req.params.id, folderId, { userId });
    if (!updated) return errorResponse(res, 404, 'DOCUMENT_NOT_FOUND', 'No document with that ID.');
    res.json({ id: updated.id, folderId: updated.folderId ?? null });
  } catch (err) {
    console.error('[documents] move to folder failed:', err.message);
    errorResponse(res, ...routeError(err, 'MOVE_FAILED', "Couldn't move that document. Please try again."));
  }
});

// DELETE /api/documents/:id
router.delete('/:id', async (req, res) => {
  try {
    const userId = ownerId(req);
    const doc = await documentStore.get(req.params.id, { userId });
    if (!doc) return errorResponse(res, 404, 'DOCUMENT_NOT_FOUND', 'No document with that ID.');

    try {
      await deleteByDocumentId(req.params.id, doc.chunkCount);
    } catch (pineconeErr) {
      // If Pinecone isn't configured yet, still allow metadata cleanup to proceed
      console.warn(`[documents] Pinecone delete skipped/failed for ${req.params.id}:`, pineconeErr.message);
    }

    try {
      await chunkStore.deleteByDocumentId(req.params.id);
    } catch (chunkErr) {
      console.warn(`[documents] chunks table delete skipped/failed for ${req.params.id}:`, chunkErr.message);
    }

    await documentStore.remove(req.params.id, { userId });
    res.json({ success: true });
  } catch (err) {
    console.error('[documents] delete failed:', err.message);
    errorResponse(res, ...routeError(err, 'DELETE_FAILED', "Couldn't delete that document. Please try again."));
  }
});

module.exports = router;
