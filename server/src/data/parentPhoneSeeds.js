/**
 * Parent Phone Numbers Seed Dataset (USN-Ordered per Semester)
 * Extracted from uploaded official Excel reports:
 *   - Sem 1 (1st Year, 57 students): excelreport (9)
 *   - Sem 3 (2nd Year, 69 numbers, applied to available Sem 3 students): excelreport (8)
 *   - Sem 5 (3rd Year, 69 students): excelreport (7)
 *   - Sem 7 (4th Year, 69 students): excelreport (6)
 * Note: Trailing row 9740101796 present at the end of every sheet is excluded.
 */

const fs = require('fs');
const path = require('path');

const PARENT_PHONE_BY_SEMESTER = {
  // 1st Year (Sem 1) - excelreport (9) [rows 2..58]
  1: [
    '9762055810', '9902940828', '8930123391', '9980712678', '9972895081',
    '9482020664', '9886490213', '9591482842', '9448771620', '9481449929',
    '9036056102', '8861524703', '9448564268', '9964269337', '7798663916',
    '9448755276', '9740829817', '9483949553', '8880304916', '9886758804',
    '9622841843', '9620970071', '9620317889', '9740751827', '7406413340',
    '9880150359', '9880877917', '9148079265', '7022596125', '9972937877',
    '9448636973', '9449616135', '9972191085', '9538669560', '8497083683',
    '9008059361', '9448164608', '7411856833', '9844440251', '8884051529',
    '9980302388', '9448236360', '9663319769', '9880240613', '9480666772',
    '9448341192', '7483171647', '9632749616', '9481448750', '9886553316',
    '9538669560', '8884993700', '8095056763', '9945267705', '9906275452',
    '8453480534', '9558628682'
  ],

  // 2nd Year (Sem 3) - excelreport (8) [rows 2..70]
  3: [
    '7795791059', '9945039236', '9449734656', '9620797909', '9035599452',
    '9886511534', '9902693377', '8217859122', '9731747801', '9480552212',
    '9902228851', '9206040921', '9535594787', '9845970863', '9164691155',
    '9448433525', '8217296650', '9448862769', '9480083636', '9448317063',
    '9591208346', '9620626968', '7019737525', '9591337759', '8105191518',
    '9900529237', '8050331968', '8971360541', '7348864878', '7676832946',
    '9480022038', '9901446254', '9886153096', '8792217674', '7676872566',
    '9449187289', '7019376893', '9632012013', '9008532202', '8971494386',
    '9632414266', '8073498769', '9538424866', '9535652425', '9916202486',
    '9481953637', '6361725962', '9980969000', '9448587691', '9448821733',
    '8722622584', '9945565638', '9008450372', '9844410126', '9886552275',
    '9739584342', '9945133595', '7019656198', '9481731687', '9742850053',
    '9481521680', '9980318544', '9740629723', '9743626641', '9901810501',
    '9972784331', '8310919783', '8095398186', '8762697893'
  ],

  // 3rd Year (Sem 5) - excelreport (7) [rows 2..70]
  5: [
    '9902679823', '8709161203', '9538924436', '9582925925', '9241386287',
    '9902666423', '9663673874', '9980242738', '9449570305', '9637505222',
    '9844381130', '9743610333', '9535648883', '9964706570', '9880253141',
    '7899805058', '9739743222', '9739623988', '9590558436', '6362499351',
    '9448028397', '8971200321', '9448837917', '9342991343', '9591268085',
    '9342664425', '9448559793', '9448331644', '8277471560', '8310064687',
    '9448317178', '7892323256', '9481337212', '9448023696', '9900469711',
    '9731689044', '9480027227', '9342559394', '9845105392', '9036928014',
    '8431773102', '9900930407', '9481280659', '9632258240', '9449190721',
    '9448078279', '9541314434', '9731918403', '9980383138', '9663159162',
    '6362304835', '9482529095', '9448308476', '9886977890', '9902669789',
    '9880892560', '7892101120', '8088388816', '8317402068', '7899395777',
    '9900213036', '9900948170', '6362382558', '7975902710', '9241683296',
    '8951155517', '9945937127', '9731646349', '9843477115'
  ],

  // 4th Year (Sem 7) - excelreport (6) [rows 2..70]
  7: [
    '9945331204', '9448416547', '8660648164', '9449914536', '9980659926',
    '9964020878', '9448837659', '9449638732', '7337620071', '9448365669',
    '8073308134', '7006849221', '9916063994', '9448838310', '9481012030',
    '8197777647', '7975150414', '7411048100', '9964321808', '8861112979',
    '9019203497', '9449543235', '9916255538', '9845860610', '9480236388',
    '7093135449', '9663548177', '7892095011', '7676291496', '9741948403',
    '9448153548', '9886628365', '9606497020', '8722774426', '9353707256',
    '9611520916', '9481556946', '9980199981', '9845093347', '9845772738',
    '9740101038', '9886157934', '8618257814', '6364040854', '9481010641',
    '9448752254', '9632241468', '9980899689', '9448223616', '8147399531',
    '8095016177', '7353681020', '9901768353', '9448934820', '9538531332',
    '8867478810', '9480793765', '9741950084', '9448822194', '9886378245',
    '9880685833', '9482132476', '884123132', '9890702414', '7795028967',
    '9731620575', '9980648580', '9482620542', '7507627417'
  ]
};

/**
 * Assign parent_phone USN-wise per semester onto an array of student objects.
 * Assigns only for students currently available in each semester.
 * @param {Array<object>} students
 * @returns {{ students: Array<object>, assignedCount: number, bySemester: object }}
 */
function applyParentPhonesToStudents(students) {
  const bySem = {};
  students.forEach((st) => {
    const sem = Number(st.semester);
    if (!bySem[sem]) bySem[sem] = [];
    bySem[sem].push(st);
  });

  let assignedCount = 0;
  const semCounts = {};

  Object.entries(bySem).forEach(([semKey, list]) => {
    const sem = Number(semKey);
    const numbers = PARENT_PHONE_BY_SEMESTER[sem];
    if (!numbers || numbers.length === 0) return;

    list.sort((a, b) => String(a.usn || '').localeCompare(String(b.usn || '')));
    let countForSem = 0;
    list.forEach((st, idx) => {
      if (idx < numbers.length && numbers[idx]) {
        st.parent_phone = String(numbers[idx]).trim();
        assignedCount++;
        countForSem++;
      }
    });
    semCounts[sem] = countForSem;
  });

  return { students, assignedCount, bySemester: semCounts };
}

let cachedFallbackStudents = null;
let cachedFallbackFaculty = null;

function getFallbackStudents() {
  if (cachedFallbackStudents) return cachedFallbackStudents;
  try {
    const p = path.join(__dirname, '..', '..', 'db', 'actual_students.json');
    if (fs.existsSync(p)) {
      cachedFallbackStudents = JSON.parse(fs.readFileSync(p, 'utf8'));
      return cachedFallbackStudents;
    }
  } catch (_) {}
  return [];
}

function getFallbackFaculty() {
  if (cachedFallbackFaculty) return cachedFallbackFaculty;
  try {
    const p = path.join(__dirname, '..', '..', 'db', 'actual_faculty.json');
    if (fs.existsSync(p)) {
      cachedFallbackFaculty = JSON.parse(fs.readFileSync(p, 'utf8'));
      return cachedFallbackFaculty;
    }
  } catch (_) {}
  return [];
}

function getFallbackStudentByUsnOrUserId(usnOrUserId) {
  const key = String(usnOrUserId || '').trim();
  if (!key) return null;
  const list = getFallbackStudents();
  return list.find(
    (s) =>
      String(s.usn || '').toUpperCase() === key.toUpperCase() ||
      (s.user_id !== undefined && s.user_id !== null && String(s.user_id) === key)
  ) || null;
}

function getParentPhoneForUsn(usn) {
  const st = getFallbackStudentByUsnOrUserId(usn);
  return (st && st.parent_phone) ? st.parent_phone : '';
}

/**
 * Idempotently sync parent_phone into PostgreSQL students table for any rows missing parent_phone.
 * @param {import('pg').Pool} pool
 */
async function syncParentPhonesToDb(pool) {
  if (!pool) return;
  try {
    const res = await pool.query(
      `SELECT usn, semester, parent_phone
       FROM students
       WHERE semester IN (1, 3, 5, 7)
       ORDER BY semester ASC, UPPER(usn) ASC`
    );
    if (!res.rows || res.rows.length === 0) return;

    const fallbackMap = new Map();
    getFallbackStudents().forEach((st) => {
      if (st.usn && st.parent_phone) {
        fallbackMap.set(String(st.usn).trim().toUpperCase(), st.parent_phone);
      }
    });

    const bySem = {};
    res.rows.forEach((row) => {
      const sem = Number(row.semester);
      if (!bySem[sem]) bySem[sem] = [];
      bySem[sem].push(row);
    });

    for (const [semKey, rows] of Object.entries(bySem)) {
      const sem = Number(semKey);
      const numbers = PARENT_PHONE_BY_SEMESTER[sem] || [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (row.parent_phone && String(row.parent_phone).trim() !== '') continue;
        const cleanUsn = String(row.usn || '').trim().toUpperCase();
        const phone = fallbackMap.get(cleanUsn) || numbers[i] || null;
        if (phone) {
          await pool.query(
            `UPDATE students SET parent_phone = $1 WHERE UPPER(usn) = $2 AND (parent_phone IS NULL OR TRIM(parent_phone) = '')`,
            [phone, cleanUsn]
          );
        }
      }
    }
  } catch (err) {
    console.warn('[parentPhoneSeeds] syncParentPhonesToDb notice:', err.message);
  }
}

module.exports = {
  PARENT_PHONE_BY_SEMESTER,
  applyParentPhonesToStudents,
  getFallbackStudents,
  getFallbackFaculty,
  getFallbackStudentByUsnOrUserId,
  getParentPhoneForUsn,
  syncParentPhonesToDb
};
