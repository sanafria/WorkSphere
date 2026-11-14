const db = require('../src/config/db');

async function seedExactTimetable() {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Delete existing entries for Sem 3, 5, 7
    await client.query("DELETE FROM timetable_entries WHERE semester IN (3, 5, 7) AND academic_year = '2026-2027'");

    // Get subject ids map
    const subRes = await client.query('SELECT subject_id, code, name, semester FROM subjects WHERE semester IN (3, 5, 7)');
    const subMap = {};
    subRes.rows.forEach(r => {
      subMap[`${r.semester}_${r.code.toUpperCase()}`] = r.subject_id;
    });

    console.log('Subject mapping found:', Object.keys(subMap).length);

    // List of all exact sessions
    const entries = [
      // ========================== SEMESTER 3 (Hall No: 30) ==========================
      // Mon
      { sem: 3, code: '22UISC301', fac: 'ISDT09', asst: null, batch: 'All', day: 'Monday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 30' },
      { sem: 3, code: '22UISC305', fac: 'ISDT15', asst: null, batch: 'All', day: 'Monday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 30' },
      { sem: 3, code: '22UISC302', fac: 'ISDT24', asst: null, batch: 'All', day: 'Monday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 30' },
      { sem: 3, code: '22UISC300', fac: 'ISDT28', asst: null, batch: 'All', day: 'Monday', slot: '12:30 - 13:30', start: '12:30', end: '13:30', room: 'Hall 30' },
      // Mon Lab (2:30 to 4:30 PM - 2 hours) -> DS LAB-B1 (ISDT15/09) / DC LAB-B2 (ISDT28/33) / IWP LAB-B3 (ISDT32/24)
      { sem: 3, code: '22UISC304', fac: 'ISDT15', asst: 'ISDT09', batch: 'B1', day: 'Monday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'DS Lab (B1)' },
      { sem: 3, code: '22UISC304', fac: 'ISDT15', asst: 'ISDT09', batch: 'B1', day: 'Monday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'DS Lab (B1)' },
      { sem: 3, code: '22UISC303', fac: 'ISDT28', asst: 'ISDT33', batch: 'B2', day: 'Monday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'DC Lab (B2)' },
      { sem: 3, code: '22UISC303', fac: 'ISDT28', asst: 'ISDT33', batch: 'B2', day: 'Monday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'DC Lab (B2)' },
      { sem: 3, code: '22UISE321', fac: 'ISDT32', asst: 'ISDT24', batch: 'B3', day: 'Monday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'IWP Lab (B3)' },
      { sem: 3, code: '22UISE321', fac: 'ISDT32', asst: 'ISDT24', batch: 'B3', day: 'Monday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'IWP Lab (B3)' },

      // Tue
      { sem: 3, code: '22UMAC300', fac: null, asst: null, batch: 'All', day: 'Tuesday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 30' },
      { sem: 3, code: '22UISC302', fac: 'ISDT24', asst: null, batch: 'All', day: 'Tuesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 30' },
      { sem: 3, code: '22UISC300', fac: 'ISDT28', asst: null, batch: 'All', day: 'Tuesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 30' },
      // Tue Lab (2:30 to 4:30 PM) -> DS LAB-B2 / DC LAB-B3 / IWP LAB-B1
      { sem: 3, code: '22UISC304', fac: 'ISDT15', asst: 'ISDT09', batch: 'B2', day: 'Tuesday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'DS Lab (B2)' },
      { sem: 3, code: '22UISC304', fac: 'ISDT15', asst: 'ISDT09', batch: 'B2', day: 'Tuesday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'DS Lab (B2)' },
      { sem: 3, code: '22UISC303', fac: 'ISDT28', asst: 'ISDT33', batch: 'B3', day: 'Tuesday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'DC Lab (B3)' },
      { sem: 3, code: '22UISC303', fac: 'ISDT28', asst: 'ISDT33', batch: 'B3', day: 'Tuesday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'DC Lab (B3)' },
      { sem: 3, code: '22UISE321', fac: 'ISDT32', asst: 'ISDT24', batch: 'B1', day: 'Tuesday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'IWP Lab (B1)' },
      { sem: 3, code: '22UISE321', fac: 'ISDT32', asst: 'ISDT24', batch: 'B1', day: 'Tuesday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'IWP Lab (B1)' },

      // Wed
      { sem: 3, code: '22UISC305', fac: 'ISDT15', asst: null, batch: 'All', day: 'Wednesday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 30' },
      // Wed Lab (10:30 to 12:30 PM) -> DS LAB-B3 / DC LAB-B1 / IWP LAB-B2
      { sem: 3, code: '22UISC304', fac: 'ISDT15', asst: 'ISDT09', batch: 'B3', day: 'Wednesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'DS Lab (B3)' },
      { sem: 3, code: '22UISC304', fac: 'ISDT15', asst: 'ISDT09', batch: 'B3', day: 'Wednesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'DS Lab (B3)' },
      { sem: 3, code: '22UISC303', fac: 'ISDT28', asst: 'ISDT33', batch: 'B1', day: 'Wednesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'DC Lab (B1)' },
      { sem: 3, code: '22UISC303', fac: 'ISDT28', asst: 'ISDT33', batch: 'B1', day: 'Wednesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'DC Lab (B1)' },
      { sem: 3, code: '22UISE321', fac: 'ISDT32', asst: 'ISDT24', batch: 'B2', day: 'Wednesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'IWP Lab (B2)' },
      { sem: 3, code: '22UISE321', fac: 'ISDT32', asst: 'ISDT24', batch: 'B2', day: 'Wednesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'IWP Lab (B2)' },
      { sem: 3, code: '22UMAC300', fac: null, asst: null, batch: 'All', day: 'Wednesday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'Hall 30' },
      { sem: 3, code: '22UMAC300', fac: null, asst: null, batch: 'All', day: 'Wednesday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'Hall 30' },

      // Thu
      { sem: 3, code: '22UISC305', fac: 'ISDT15', asst: null, batch: 'All', day: 'Thursday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 30' },
      { sem: 3, code: '22UISC300', fac: 'ISDT28', asst: null, batch: 'All', day: 'Thursday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 30' },
      { sem: 3, code: '22UMAC300', fac: null, asst: null, batch: 'All', day: 'Thursday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 30' },
      { sem: 3, code: '22UMBA301', fac: null, asst: null, batch: 'All', day: 'Thursday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'Hall 30' },
      { sem: 3, code: '22UNSK307', fac: 'ISDT16', asst: null, batch: 'All', day: 'Thursday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'Hall 30' },

      // Fri
      { sem: 3, code: '22UISC301', fac: 'ISDT09', asst: null, batch: 'All', day: 'Friday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 30' },
      { sem: 3, code: '22UISC302', fac: 'ISDT24', asst: null, batch: 'All', day: 'Friday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 30' },
      { sem: 3, code: '22UISC300', fac: 'ISDT28', asst: null, batch: 'All', day: 'Friday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 30' },
      { sem: 3, code: '22UMBA301', fac: null, asst: null, batch: 'All', day: 'Friday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'Hall 30' },

      // Sat
      { sem: 3, code: '22UISC507', fac: 'ISDT16', asst: null, batch: 'All', day: 'Saturday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 30' },
      { sem: 3, code: '22UISC305', fac: 'ISDT15', asst: null, batch: 'All', day: 'Saturday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 30' },
      { sem: 3, code: '22UISC301', fac: 'ISDT09', asst: null, batch: 'All', day: 'Saturday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 30' },

      // ========================== SEMESTER 5 (Hall No: 32) ==========================
      // Mon
      { sem: 5, code: '22UISC500', fac: 'ISDT37', asst: null, batch: 'All', day: 'Monday', slot: '08:00 - 09:00', start: '08:00', end: '09:00', room: 'Hall 32' },
      { sem: 5, code: '22UISC501', fac: 'ISDT42', asst: null, batch: 'All', day: 'Monday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32' },
      // Mon Lab (10:30 - 12:30) -> DBMS LAB-B1 (ISDT31/09) / JAVA LAB-B2 (ISDT42/37)
      { sem: 5, code: '22UISL503', fac: 'ISDT31', asst: 'ISDT09', batch: 'B1', day: 'Monday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'DBMS Lab (B1)' },
      { sem: 5, code: '22UISL503', fac: 'ISDT31', asst: 'ISDT09', batch: 'B1', day: 'Monday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'DBMS Lab (B1)' },
      { sem: 5, code: '22UISL504', fac: 'ISDT42', asst: 'ISDT37', batch: 'B2', day: 'Monday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Java Lab (B2)' },
      { sem: 5, code: '22UISL504', fac: 'ISDT42', asst: 'ISDT37', batch: 'B2', day: 'Monday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Java Lab (B2)' },

      // Tue
      { sem: 5, code: '22URMK506', fac: 'ISDT33', asst: null, batch: 'All', day: 'Tuesday', slot: '08:00 - 09:00', start: '08:00', end: '09:00', room: 'Hall 32' },
      { sem: 5, code: '22UISE522', fac: 'ISDT24', asst: 'ISDT32', batch: 'All', day: 'Tuesday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (ADS/HCI)' },
      { sem: 5, code: '22UISC501', fac: 'ISDT42', asst: null, batch: 'All', day: 'Tuesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32' },
      { sem: 5, code: '22UISC502', fac: 'ISDT31', asst: null, batch: 'All', day: 'Tuesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 32' },

      // Wed
      { sem: 5, code: '22UISC500', fac: 'ISDT37', asst: null, batch: 'All', day: 'Wednesday', slot: '08:00 - 09:00', start: '08:00', end: '09:00', room: 'Hall 32' },
      { sem: 5, code: '22UISE522', fac: 'ISDT24', asst: 'ISDT32', batch: 'All', day: 'Wednesday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (ADS/HCI)' },
      { sem: 5, code: '22UISC501', fac: 'ISDT42', asst: null, batch: 'All', day: 'Wednesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32' },
      { sem: 5, code: '22UISC502', fac: 'ISDT31', asst: null, batch: 'All', day: 'Wednesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 32' },

      // Thu
      { sem: 5, code: '22UISC502', fac: 'ISDT31', asst: null, batch: 'All', day: 'Thursday', slot: '08:00 - 09:00', start: '08:00', end: '09:00', room: 'Hall 32' },
      { sem: 5, code: '22UISE522', fac: 'ISDT24', asst: 'ISDT32', batch: 'All', day: 'Thursday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (ADS/HCI)' },
      // Thu Lab (10:30 - 12:30) -> DBMS LAB-B2 / JAVA LAB-B3
      { sem: 5, code: '22UISL503', fac: 'ISDT31', asst: 'ISDT09', batch: 'B2', day: 'Thursday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'DBMS Lab (B2)' },
      { sem: 5, code: '22UISL503', fac: 'ISDT31', asst: 'ISDT09', batch: 'B2', day: 'Thursday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'DBMS Lab (B2)' },
      { sem: 5, code: '22UISL504', fac: 'ISDT42', asst: 'ISDT37', batch: 'B3', day: 'Thursday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Java Lab (B3)' },
      { sem: 5, code: '22UISL504', fac: 'ISDT42', asst: 'ISDT37', batch: 'B3', day: 'Thursday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Java Lab (B3)' },
      { sem: 5, code: '22UPYS509', fac: 'ISDT16', asst: null, batch: 'All', day: 'Thursday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'Hall 32 (YOGA)' },

      // Fri
      { sem: 5, code: '22UIES507', fac: 'ISDT16', asst: null, batch: 'All', day: 'Friday', slot: '08:00 - 09:00', start: '08:00', end: '09:00', room: 'Hall 32' },
      { sem: 5, code: '22UISC502', fac: 'ISDT31', asst: null, batch: 'All', day: 'Friday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32' },
      // Fri Lab (10:30 - 12:30) -> DBMS LAB-B3 / JAVA LAB-B1
      { sem: 5, code: '22UISL503', fac: 'ISDT31', asst: 'ISDT09', batch: 'B3', day: 'Friday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'DBMS Lab (B3)' },
      { sem: 5, code: '22UISL503', fac: 'ISDT31', asst: 'ISDT09', batch: 'B3', day: 'Friday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'DBMS Lab (B3)' },
      { sem: 5, code: '22UISL504', fac: 'ISDT42', asst: 'ISDT37', batch: 'B1', day: 'Friday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Java Lab (B1)' },
      { sem: 5, code: '22UISL504', fac: 'ISDT42', asst: 'ISDT37', batch: 'B1', day: 'Friday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Java Lab (B1)' },

      // Sat
      { sem: 5, code: '22UISE522', fac: 'ISDT24', asst: 'ISDT32', batch: 'All', day: 'Saturday', slot: '08:00 - 09:00', start: '08:00', end: '09:00', room: 'Hall 32 (ADS/HCI)' },
      { sem: 5, code: '22URMK506', fac: 'ISDT33', asst: null, batch: 'All', day: 'Saturday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32' },
      { sem: 5, code: '22UISC500', fac: 'ISDT37', asst: null, batch: 'All', day: 'Saturday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32' },
      { sem: 5, code: '22UISC501', fac: 'ISDT42', asst: null, batch: 'All', day: 'Saturday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 32' },

      // ========================== SEMESTER 7 (Hall No: 32) ==========================
      // Mon
      { sem: 7, code: '22UIS0742', fac: 'ISDT16', asst: null, batch: 'All', day: 'Monday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (SCM INT)' },
      { sem: 7, code: '22UISE732', fac: 'ISDT34', asst: null, batch: 'All', day: 'Monday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32 (CC)' },
      // Mon Lab (11:30 - 13:30) -> ML LAB-B1
      { sem: 7, code: '22UISL701', fac: 'ISDT33', asst: 'ISDT32', batch: 'B1', day: 'Monday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'ML Lab (B1)' },
      { sem: 7, code: '22UISL701', fac: 'ISDT33', asst: 'ISDT32', batch: 'B1', day: 'Monday', slot: '12:30 - 13:30', start: '12:30', end: '13:30', room: 'ML Lab (B1)' },

      // Tue
      { sem: 7, code: '22UIS0742', fac: 'ISDT16', asst: null, batch: 'All', day: 'Tuesday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (SCM OP)' },
      // Tue Lab (10:30 - 12:30) -> ML LAB-B2
      { sem: 7, code: '22UISL701', fac: 'ISDT33', asst: 'ISDT32', batch: 'B2', day: 'Tuesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'ML Lab (B2)' },
      { sem: 7, code: '22UISL701', fac: 'ISDT33', asst: 'ISDT32', batch: 'B2', day: 'Tuesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'ML Lab (B2)' },

      // Wed
      { sem: 7, code: '22UIS0742', fac: 'ISDT16', asst: null, batch: 'All', day: 'Wednesday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (SCM OP)' },
      { sem: 7, code: '22UISE722', fac: 'ISDT33', asst: null, batch: 'All', day: 'Wednesday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32 (EC)' },
      { sem: 7, code: '22UIS0742', fac: 'ISDT16', asst: null, batch: 'All', day: 'Wednesday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 32 (SCM INT)' },
      { sem: 7, code: '22UISC700', fac: 'ISDT28', asst: null, batch: 'All', day: 'Wednesday', slot: '12:30 - 13:30', start: '12:30', end: '13:30', room: 'Hall 32 (CSC)' },
      // Wed Lab (2:30 - 4:30) -> ML LAB-B3
      { sem: 7, code: '22UISL701', fac: 'ISDT33', asst: 'ISDT32', batch: 'B3', day: 'Wednesday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'ML Lab (B3)' },
      { sem: 7, code: '22UISL701', fac: 'ISDT33', asst: 'ISDT32', batch: 'B3', day: 'Wednesday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'ML Lab (B3)' },

      // Thu
      { sem: 7, code: '22UISC700', fac: 'ISDT28', asst: null, batch: 'All', day: 'Thursday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (CSC)' },
      { sem: 7, code: '22UISE722', fac: 'ISDT33', asst: null, batch: 'All', day: 'Thursday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32 (EC)' },
      { sem: 7, code: '22UIS0742', fac: 'ISDT16', asst: null, batch: 'All', day: 'Thursday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 32 (SCM OP)' },
      // Thu Major Project-I (2:30 - 4:30 PM)
      { sem: 7, code: '22UISL702', fac: 'ISDT24', asst: null, batch: 'All', day: 'Thursday', slot: '14:30 - 15:30', start: '14:30', end: '15:30', room: 'Project Lab' },
      { sem: 7, code: '22UISL702', fac: 'ISDT24', asst: null, batch: 'All', day: 'Thursday', slot: '15:30 - 16:30', start: '15:30', end: '16:30', room: 'Project Lab' },

      // Fri
      { sem: 7, code: '22UISC700', fac: 'ISDT28', asst: null, batch: 'All', day: 'Friday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (CSC)' },
      { sem: 7, code: '22UISE732', fac: 'ISDT34', asst: null, batch: 'All', day: 'Friday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32 (CC)' },
      { sem: 7, code: '22UISE722', fac: 'ISDT33', asst: null, batch: 'All', day: 'Friday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 32 (EC)' },

      // Sat
      { sem: 7, code: '22UISE732', fac: 'ISDT34', asst: null, batch: 'All', day: 'Saturday', slot: '09:00 - 10:00', start: '09:00', end: '10:00', room: 'Hall 32 (CC)' },
      { sem: 7, code: '22UISC700', fac: 'ISDT28', asst: null, batch: 'All', day: 'Saturday', slot: '10:30 - 11:30', start: '10:30', end: '11:30', room: 'Hall 32 (CSC)' },
      { sem: 7, code: '22UIS0742', fac: 'ISDT16', asst: null, batch: 'All', day: 'Saturday', slot: '11:30 - 12:30', start: '11:30', end: '12:30', room: 'Hall 32 (SCM INT)' }
    ];

    let inserted = 0;
    for (const e of entries) {
      const subKey = `${e.sem}_${e.code.toUpperCase()}`;
      const subjectId = subMap[subKey];
      if (!subjectId) {
        console.warn(`Subject not found for key: ${subKey}`);
        continue;
      }

      await client.query(`
        INSERT INTO timetable_entries 
        (semester, section, subject_id, faculty_id, assistant_faculty_id, batch, day_of_week, start_time, end_time, time_slot, room_number, academic_year, is_published)
        VALUES ($1, 'A', $2, $3, $4, $5, $6, $7, $8, $9, $10, '2026-2027', true)
      `, [
        e.sem,
        subjectId,
        e.fac,
        e.asst,
        e.batch || 'All',
        e.day,
        e.start,
        e.end,
        e.slot,
        e.room
      ]);
      inserted++;
    }

    await client.query('COMMIT');
    console.log(`Successfully seeded ${inserted} exact official timetable entries!`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', err);
  } finally {
    client.release();
    process.exit(0);
  }
}

seedExactTimetable();
