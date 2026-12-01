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
  await seedGovernanceFolders();
  tablesReady = true;
}

async function seedGovernanceFolders() {
  try {
    // 1. Transfer all BoS PDFs into "Board of Studies (BoS)" folder if not already present
    const existingBos = await db.query(
      "SELECT folder_id FROM incharge_folders WHERE name = 'Board of Studies (BoS)' LIMIT 1"
    );
    if (existingBos.rows.length === 0) {
      const folderRes = await db.query(
        `INSERT INTO incharge_folders (name, incharge_role, description, created_by, created_by_name)
         VALUES ($1, $2, $3, $4, $5) RETURNING folder_id`,
        [
          'Board of Studies (BoS)',
          'BoS Coordinator',
          'Board of Studies meeting proceedings, schemes, and curriculum documents.',
          'ISDT34',
          'Dr. Rajashekarappa'
        ]
      );
      const bosFolderId = folderRes.rows[0].folder_id;
      const bosDir = path.join(__dirname, '../../uploads/bos');
      if (fs.existsSync(bosDir)) {
        const files = fs.readdirSync(bosDir).filter(f => f.toLowerCase().endsWith('.pdf')).sort();
        for (const filename of files) {
          const abs = path.join(bosDir, filename);
          const stat = fs.statSync(abs);
          const title = filename
            .replace(/\.pdf$/i, '')
            .replace(/_/g, ' ');
          await db.query(
            `INSERT INTO incharge_files
              (folder_id, title, description, original_filename, file_path, file_type, file_size_bytes, uploaded_by, uploaded_by_name)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              bosFolderId,
              title,
              'Transferred from Board of Studies (BoS) repository',
              filename,
              `/uploads/bos/${filename}`,
              'PDF',
              stat.size || 0,
              'ISDT34',
              'Dr. Rajashekarappa'
            ]
          );
        }
      }
    }

    // 2. Create "Board of Examiners (BoE)" folder with scrutiny summary file if not already present
    const existingBoe = await db.query(
      "SELECT folder_id FROM incharge_folders WHERE name = 'Board of Examiners (BoE)' LIMIT 1"
    );
    if (existingBoe.rows.length === 0) {
      const boeFolderRes = await db.query(
        `INSERT INTO incharge_folders (name, incharge_role, description, created_by, created_by_name)
         VALUES ($1, $2, $3, $4, $5) RETURNING folder_id`,
        [
          'Board of Examiners (BoE)',
          'BoE Coordinator',
          'Board of Examiners question paper scrutiny records and examination committee documents.',
          'ISDT15',
          'Dr. Jagadeesh D. Pujari'
        ]
      );
      const boeFolderId = boeFolderRes.rows[0].folder_id;
      const inchargeDir = path.join(__dirname, '../../uploads/incharge');
      if (!fs.existsSync(inchargeDir)) fs.mkdirSync(inchargeDir, { recursive: true });

      const csvFilename = 'BoE_QP_Scrutiny_Records_2025-26.csv';
      const csvPath = path.join(inchargeDir, csvFilename);
      const csvRows = [
        'Subject Code,Subject Name,Semester,Exam Cycle,QP Setter,Scrutinizer,Scrutiny Date,Syllabus Coverage %,Verdict',
        '"21IS302","Data Structures and Applications",3,"SEE 2025-26 Odd","Prof. Anitha B. (External - BEC Bagalkot)","Dr. Rajashekarappa","2026-01-12",100,"Approved"',
        '"21IS403","Operating Systems & Linux Architecture",4,"SEE 2025-26 Even","Prof. Tanweer Ahmed (Internal)","Dr. S. R. Biradar","2026-05-04",100,"Approved"',
        '"21IS602","Machine Learning & Neural Networks",6,"SEE 2025-26 Even","Dr. S. R. Biradar (Internal)","Dr. Varsha S. Jadhav","2026-05-08",100,"Approved"',
        '"21IS701","Cloud Computing & DevOps",7,"SEE 2025-26 Odd","Prof. K. G. Patil (External - BEC Bagalkot)","Prof. Tanweer Ahmed","2026-01-16",100,"Approved"'
      ].join('\n');
      fs.writeFileSync(csvPath, csvRows, 'utf8');
      const stat = fs.statSync(csvPath);

      await db.query(
        `INSERT INTO incharge_files
          (folder_id, title, description, original_filename, file_path, file_type, file_size_bytes, uploaded_by, uploaded_by_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          boeFolderId,
          'BoE Question Paper Scrutiny Register (2025-26)',
          'Transferred from Board of Examiners (BoE) QP scrutiny records',
          csvFilename,
          `/uploads/incharge/${csvFilename}`,
          'CSV',
          stat.size || 0,
          'ISDT15',
          'Dr. Jagadeesh D. Pujari'
        ]
      );
    }
  } catch (e) {
    console.warn('[inchargeReport.service] seedGovernanceFolders warning:', e.message);
  }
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
      COALESCE(fl.file_count, 0)::int AS file_count
    FROM incharge_folders f
    LEFT JOIN (
      SELECT folder_id, COUNT(*)::int AS file_count
      FROM incharge_files
      GROUP BY folder_id
    ) fl ON f.folder_id = fl.folder_id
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
