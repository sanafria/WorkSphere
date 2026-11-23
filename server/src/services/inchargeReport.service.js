const db = require('../config/db');
const fs = require('fs');
const path = require('path');

let tablesReady = false;

async function ensureTables() {
  if (tablesReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS incharge_folders (
      folder_id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      incharge_role VARCHAR(150),
      description TEXT,
      created_by VARCHAR(50),
      created_by_name VARCHAR(150),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS incharge_files (
      file_id SERIAL PRIMARY KEY,
      folder_id INTEGER NOT NULL REFERENCES incharge_folders(folder_id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      original_filename VARCHAR(255) NOT NULL,
      file_path VARCHAR(500) NOT NULL,
      file_type VARCHAR(50),
      file_size_bytes INTEGER DEFAULT 0,
      uploaded_by VARCHAR(50),
      uploaded_by_name VARCHAR(150),
      uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  tablesReady = true;
}

async function resolveActor(user) {
  if (!user) return { id: 'UNKNOWN', name: 'Faculty' };
  const userId = user.user_id || user.id;
  let actorId = String(userId || 'UNKNOWN');
  let actorName = user.name || 'Faculty';

  try {
    const fRes = await db.query(
      'SELECT faculty_id, name FROM faculty WHERE user_id = $1 OR email = $2 LIMIT 1',
      [userId || null, user.email || null]
    );
    if (fRes.rows.length > 0) {
      actorId = fRes.rows[0].faculty_id;
      actorName = fRes.rows[0].name;
      return { id: actorId, name: actorName };
    }
    if (userId) {
      const uRes = await db.query('SELECT name FROM users WHERE user_id = $1 LIMIT 1', [userId]);
      if (uRes.rows.length > 0) actorName = uRes.rows[0].name;
    }
  } catch (e) {}

  return { id: actorId, name: actorName };
}

async function getFolders() {
  await ensureTables();
  const res = await db.query(`
    SELECT
      f.*,
      COUNT(fl.file_id)::int AS file_count
    FROM incharge_folders f
    LEFT JOIN incharge_files fl ON f.folder_id = fl.folder_id
    GROUP BY f.folder_id
    ORDER BY f.created_at DESC, f.folder_id DESC
  `);
  return res.rows;
}

async function createFolder({ name, incharge_role, description }, user) {
  await ensureTables();
  if (!name || !name.trim()) {
    const err = new Error('Subfolder name is required');
    err.statusCode = 400;
    throw err;
  }
  const actor = await resolveActor(user);
  const res = await db.query(
    `INSERT INTO incharge_folders (name, incharge_role, description, created_by, created_by_name)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *, 0 AS file_count`,
    [
      name.trim(),
      (incharge_role || '').trim() || 'Incharge',
      (description || '').trim() || null,
      actor.id,
      actor.name
    ]
  );
  return res.rows[0];
}

async function deleteFolder(folderId, user) {
  await ensureTables();
  const fRes = await db.query('SELECT * FROM incharge_folders WHERE folder_id = $1', [folderId]);
  if (fRes.rows.length === 0) {
    const err = new Error('Subfolder not found');
    err.statusCode = 404;
    throw err;
  }
  const folder = fRes.rows[0];
  const actor = await resolveActor(user);
  const role = (user && user.role ? user.role : '').toLowerCase();

  if (role !== 'hod' && role !== 'admin' && folder.created_by !== actor.id) {
    const err = new Error('You can only delete subfolders you created');
    err.statusCode = 403;
    throw err;
  }

  const filesRes = await db.query('SELECT file_path FROM incharge_files WHERE folder_id = $1', [folderId]);
  for (const row of filesRes.rows) {
    if (row.file_path) {
      const absPath = path.join(__dirname, '../../', row.file_path.replace(/^\/+/, ''));
      if (fs.existsSync(absPath)) {
        try { fs.unlinkSync(absPath); } catch (e) {}
      }
    }
  }

  await db.query('DELETE FROM incharge_folders WHERE folder_id = $1', [folderId]);
  return { deleted: true, folder_id: folderId };
}

async function getFilesByFolder(folderId) {
  await ensureTables();
  const folderRes = await db.query('SELECT * FROM incharge_folders WHERE folder_id = $1', [folderId]);
  if (folderRes.rows.length === 0) {
    const err = new Error('Subfolder not found');
    err.statusCode = 404;
    throw err;
  }
  const filesRes = await db.query(
    'SELECT * FROM incharge_files WHERE folder_id = $1 ORDER BY uploaded_at DESC, file_id DESC',
    [folderId]
  );
  return {
    folder: folderRes.rows[0],
    files: filesRes.rows
  };
}

async function uploadFile(folderId, { title, description }, file, user) {
  await ensureTables();
  const folderRes = await db.query('SELECT folder_id FROM incharge_folders WHERE folder_id = $1', [folderId]);
  if (folderRes.rows.length === 0) {
    const err = new Error('Subfolder not found');
    err.statusCode = 404;
    throw err;
  }
  if (!file) {
    const err = new Error('Please choose a file to upload');
    err.statusCode = 400;
    throw err;
  }

  const actor = await resolveActor(user);
  const ext = path.extname(file.originalname).replace('.', '').toUpperCase() || 'FILE';
  const relPath = `/uploads/incharge/${file.filename}`;

  const res = await db.query(
    `INSERT INTO incharge_files
      (folder_id, title, description, original_filename, file_path, file_type, file_size_bytes, uploaded_by, uploaded_by_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      folderId,
      (title || '').trim() || file.originalname,
      (description || '').trim() || null,
      file.originalname,
      relPath,
      ext,
      file.size || 0,
      actor.id,
      actor.name
    ]
  );
  return res.rows[0];
}

async function getFileById(fileId) {
  await ensureTables();
  const res = await db.query('SELECT * FROM incharge_files WHERE file_id = $1', [fileId]);
  if (res.rows.length === 0) {
    const err = new Error('File not found');
    err.statusCode = 404;
    throw err;
  }
  return res.rows[0];
}

async function deleteFile(fileId, user) {
  await ensureTables();
  const file = await getFileById(fileId);
  const actor = await resolveActor(user);
  const role = (user && user.role ? user.role : '').toLowerCase();

  if (role !== 'hod' && role !== 'admin' && file.uploaded_by !== actor.id) {
    const err = new Error('You can only delete files you uploaded');
    err.statusCode = 403;
    throw err;
  }

  if (file.file_path) {
    const absPath = path.join(__dirname, '../../', file.file_path.replace(/^\/+/, ''));
    if (fs.existsSync(absPath)) {
      try { fs.unlinkSync(absPath); } catch (e) {}
    }
  }

  await db.query('DELETE FROM incharge_files WHERE file_id = $1', [fileId]);
  return { deleted: true, file_id: fileId };
}

module.exports = {
  getFolders,
  createFolder,
  deleteFolder,
  getFilesByFolder,
  uploadFile,
  getFileById,
  deleteFile
};
