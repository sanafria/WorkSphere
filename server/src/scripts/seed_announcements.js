const db = require('../config/db');

async function migrateAndSeed() {
  try {
    console.log('Running ALTER TABLE on announcements...');
    await db.query('ALTER TABLE announcements ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP');
    await db.query("ALTER TABLE announcements ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active'");
    await db.query("ALTER TABLE announcements ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'::jsonb");
    
    // Check if announcements table has rows
    const countRes = await db.query('SELECT COUNT(*) FROM announcements');
    console.log('Current announcements count:', countRes.rows[0].count);
    
    if (parseInt(countRes.rows[0].count, 10) === 0) {
      console.log('Seeding initial department announcements...');
      const sampleAnnouncements = [
        {
          title: 'Official Notification: Conflict-Free Master Timetable (AY 2026-27) in Force',
          message: 'The official department timetable for 3rd, 5th, and 7th Semester (B.E. Information Science and Engineering) is now finalized and in force. All faculty members and students are requested to adhere strictly to the schedule. Lab sessions have been synchronized to 2-hour unified blocks.',
          target_audience: 'All',
          status: 'Active',
          published_by: 447
        },
        {
          title: 'CIE-1 Question Paper Submission & Rubrics Directive',
          message: 'All course instructors teaching 3rd, 5th, and 7th semester subjects must submit the CIE-1 question papers along with Course Outcome (CO) mapping and marking schemes to the Department Academic Committee by 25th November 2026.',
          target_audience: 'Faculty',
          status: 'Active',
          published_by: 447
        },
        {
          title: 'Mandatory 75% Attendance Requirement & Concession Guidelines',
          message: 'Students are reminded that maintaining a minimum of 75% attendance in all theory and practical courses is strictly mandatory to be eligible for semester-end examinations. In case of genuine medical emergencies or authorized sports/cultural events, concession requests must be submitted online within 3 working days.',
          target_audience: 'Students',
          status: 'Active',
          published_by: 447
        },
        {
          title: 'Department Research Colloquium & Faculty Development Program',
          message: 'The Department of ISE is organizing a one-day workshop on Advanced Machine Learning Architectures and Edge Computing on 2nd December 2026 in Hall No. 30. All faculty members are cordially invited to participate.',
          target_audience: 'Faculty',
          status: 'Active',
          published_by: 447
        },
        {
          title: 'SDMCET Annual Project Symposium & Innovation Challenge 2026',
          message: 'Final year (7th Semester) students are hereby informed that the synopsis submission for Major Project Phase-1 is scheduled for 30th November 2026. Review rubrics and project guide allocation are available on the department notice board.',
          target_audience: 'Students',
          status: 'Active',
          published_by: 447
        }
      ];

      for (const ann of sampleAnnouncements) {
        await db.query(
          `INSERT INTO announcements (title, message, target_audience, status, published_by, published_at, created_at)
           VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
          [ann.title, ann.message, ann.target_audience, ann.status, ann.published_by]
        );
      }
      console.log(`Seeded ${sampleAnnouncements.length} announcements successfully.`);
    }

    const check = await db.query('SELECT announcement_id, title, target_audience, status, published_at, created_at FROM announcements');
    console.log('Announcements in DB:', JSON.stringify(check.rows, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

migrateAndSeed();

