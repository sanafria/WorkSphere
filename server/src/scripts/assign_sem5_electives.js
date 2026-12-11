/**
 * Assign 5th Semester Program Electives (ADS 22UISE521 vs HCI 22UISE522)
 * - 34 specified USNs -> 22UISE521 (Advanced Data Structures)
 * - All remaining 5th semester students -> 22UISE522 (Human Computer Interface)
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../config/db');

const ADS_USNS = new Set([
  '2SD24IS003',
  '2SD24IS004',
  '2SD24IS009',
  '2SD24IS012',
  '2SD24IS015',
  '2SD24IS016',
  '2SD24IS017',
  '2SD24IS021',
  '2SD24IS024',
  '2SD24IS025',
  '2SD24IS027',
  '2SD24IS029',
  '2SD24IS030',
  '2SD24IS033',
  '2SD24IS035',
  '2SD24IS036',
  '2SD24IS037',
  '2SD24IS038',
  '2SD24IS041',
  '2SD24IS042',
  '2SD24IS043',
  '2SD24IS045',
  '2SD24IS046',
  '2SD24IS047',
  '2SD24IS049',
  '2SD24IS051',
  '2SD24IS052',
  '2SD24IS053',
  '2SD24IS054',
  '2SD24IS055',
  '2SD24IS057',
  '2SD24IS058',
  '2SD24IS059',
  '2SD25IS403'
]);

async function main() {
  const client = await db.pool.connect();
  try {
    // 1. Resolve ADS and HCI subject_ids
    const subRes = await client.query(
      `SELECT subject_id, code, name, semester, course_type
       FROM subjects
       WHERE UPPER(code) IN ('22UISE521', '22UISE522')
       ORDER BY code ASC`
    );

    const ads = subRes.rows.find(r => String(r.code).toUpperCase() === '22UISE521');
    const hci = subRes.rows.find(r => String(r.code).toUpperCase() === '22UISE522');

    if (!ads || !hci) {
      throw new Error(`Could not find both 22UISE521 (ADS) and 22UISE522 (HCI) in subjects table. Found: ${JSON.stringify(subRes.rows)}`);
    }

    console.log(`Found ADS: subject_id=${ads.subject_id} (${ads.code} - ${ads.name})`);
    console.log(`Found HCI: subject_id=${hci.subject_id} (${hci.code} - ${hci.name})`);

    // Ensure student_electives table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS student_electives (
        id SERIAL PRIMARY KEY,
        usn VARCHAR(50) NOT NULL,
        semester INT NOT NULL,
        academic_year VARCHAR(30) DEFAULT '2026-2027',
        subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
        elective_type VARCHAR(50) NOT NULL,
        is_locked BOOLEAN DEFAULT TRUE,
        selected_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (usn, semester, subject_id)
      )
    `);

    // 2. Fetch all 5th semester students
    const stuRes = await client.query(
      `SELECT usn, name, semester, section, COALESCE(academic_year, '2026-2027') AS academic_year
       FROM students
       WHERE semester = 5 AND (status IS NULL OR status != 'Inactive')
       ORDER BY usn ASC`
    );

    console.log(`Total active 5th semester students found: ${stuRes.rows.length}`);

    await client.query('BEGIN');

    let adsCount = 0;
    let hciCount = 0;
    const foundAdsUsns = new Set();

    for (const st of stuRes.rows) {
      const usnUpper = String(st.usn).trim().toUpperCase();
      const isAds = ADS_USNS.has(usnUpper);
      const targetSubject = isAds ? ads : hci;

      // Remove any existing Program Elective selection for this student in sem 5
      await client.query(
        `DELETE FROM student_electives
         WHERE UPPER(usn) = UPPER($1) AND semester = 5 AND elective_type = 'Program Elective'`,
        [st.usn]
      );

      // Insert the authoritative elective assignment
      await client.query(
        `INSERT INTO student_electives (usn, semester, academic_year, subject_id, elective_type, is_locked, selected_at)
         VALUES ($1, 5, $2, $3, 'Program Elective', TRUE, CURRENT_TIMESTAMP)`,
        [st.usn, st.academic_year || '2026-2027', targetSubject.subject_id]
      );

      if (isAds) {
        adsCount++;
        foundAdsUsns.add(usnUpper);
      } else {
        hciCount++;
      }
    }

    await client.query('COMMIT');

    const missingFromDb = [...ADS_USNS].filter(u => !foundAdsUsns.has(u));
    console.log(`\nSUCCESS! Updated 5th semester Program Electives in PostgreSQL:`);
    console.log(`  - ADS (22UISE521): ${adsCount} students`);
    console.log(`  - HCI (22UISE522): ${hciCount} students`);
    if (missingFromDb.length > 0) {
      console.log(`  - Note: ${missingFromDb.length} ADS USN(s) from PDF not found in Sem 5 students table: ${missingFromDb.join(', ')}`);
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Error assigning electives:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await db.pool.end();
  }
}

main();
