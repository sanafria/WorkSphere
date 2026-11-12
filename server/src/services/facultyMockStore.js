/**
 * Shared In-Memory Academic Store for Faculty Operations
 * Provides fallback data and synchronized state for:
 * - Assigned subjects
 * - Students
 * - Attendance records
 * - CIE marks
 * - Eligibility calculations
 * - Concession requests
 */

const { calculateCie, calculateAttendancePercentage, classifyEligibility, calculateAttendanceBuffer } = require('./cieEngine');

const initialSubjects = [
  {
    subject_id: 1,
    code: '18CS51',
    name: 'Computer Networks and Security',
    semester: 5,
    section: 'A',
    assigned_faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav'
  },
  {
    subject_id: 2,
    code: '18CS52',
    name: 'Database Management Systems',
    semester: 5,
    section: 'A',
    assigned_faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav'
  },
  {
    subject_id: 3,
    code: '18CS53',
    name: 'Principles of Artificial Intelligence',
    semester: 5,
    section: 'B',
    assigned_faculty_id: 'FAC-02',
    faculty_name: 'Prof. Rajesh M.'
  }
];

const initialStudents = [
  { usn: '2SD24IS001', name: 'Aditya Verma', email: 'aditya.verma@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-01', phone: '+91 98765 43210', guardian_name: 'Ramesh Verma', guardian_phone: '+91 98765 43219' },
  { usn: '2SD24IS002', name: 'Bhavana Reddy', email: 'bhavana.reddy@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-01', phone: '+91 98765 43211', guardian_name: 'Krishna Reddy', guardian_phone: '+91 98765 43220' },
  { usn: '2SD24IS003', name: 'Chetan Desai', email: 'chetan.desai@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-02', phone: '+91 98765 43212', guardian_name: 'Anand Desai', guardian_phone: '+91 98765 43221' },
  { usn: '2SD24IS004', name: 'Deepa Nair', email: 'deepa.nair@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-01', phone: '+91 98765 43213', guardian_name: 'Suresh Nair', guardian_phone: '+91 98765 43222' },
  { usn: '2SD24IS005', name: 'Eshwar Prasad', email: 'eshwar.prasad@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-01', phone: '+91 98765 43214', guardian_name: 'Gopal Prasad', guardian_phone: '+91 98765 43223' },
  { usn: '2SD24IS006', name: 'Farhan Akhtar', email: 'farhan.akhtar@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-02', phone: '+91 98765 43215', guardian_name: 'Javed Akhtar', guardian_phone: '+91 98765 43224' },
  { usn: '2SD24IS007', name: 'Gautam Rao', email: 'gautam.rao@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-01', phone: '+91 98765 43216', guardian_name: 'Narayan Rao', guardian_phone: '+91 98765 43225' },
  { usn: '2SD24IS008', name: 'Harshitha K', email: 'harshitha.k@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-02', phone: '+91 98765 43217', guardian_name: 'Kumaraswamy K', guardian_phone: '+91 98765 43226' },
  { usn: '2SD24IS009', name: 'Irfan Sheikh', email: 'irfan.sheikh@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-02', phone: '+91 98765 43218', guardian_name: 'Rahim Sheikh', guardian_phone: '+91 98765 43227' },
  { usn: '2SD24IS010', name: 'Jyothi Bhat', email: 'jyothi.bhat@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-02', phone: '+91 98765 43228', guardian_name: 'Subramanya Bhat', guardian_phone: '+91 98765 43229' },
  { usn: '2SD24IS011', name: 'Kiran Kumar', email: 'kiran.kumar@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-02', phone: '+91 98765 43230', guardian_name: 'Prakash Kumar', guardian_phone: '+91 98765 43231' },
  { usn: '2SD24IS046', name: 'Shriya Daddikar', email: 'shriya.daddikar@sdmcet.ac.in', semester: 5, section: 'A', mentor_id: 'FAC-01', phone: '+91 98765 43232', guardian_name: 'Venkatesh Daddikar', guardian_phone: '+91 98765 43233' }
];

// Initial attendance records for Subject 1 (18CS51)
const initialAttendance = [
  { usn: '2SD24IS001', subject_id: 1, classes_held: 45, classes_attended: 41, concession_added: 0 },
  { usn: '2SD24IS002', subject_id: 1, classes_held: 45, classes_attended: 39, concession_added: 0 },
  { usn: '2SD24IS003', subject_id: 1, classes_held: 45, classes_attended: 36, concession_added: 0 },
  { usn: '2SD24IS004', subject_id: 1, classes_held: 45, classes_attended: 35, concession_added: 0 }, // 77.78% (At-risk)
  { usn: '2SD24IS005', subject_id: 1, classes_held: 45, classes_attended: 31, concession_added: 0 }, // 68.89% (Detained unless concession applied)
  { usn: '2SD24IS006', subject_id: 1, classes_held: 45, classes_attended: 43, concession_added: 0 },
  { usn: '2SD24IS007', subject_id: 1, classes_held: 45, classes_attended: 28, concession_added: 0 }, // 62.22% (Detained)
  { usn: '2SD24IS008', subject_id: 1, classes_held: 45, classes_attended: 37, concession_added: 0 },
  { usn: '2SD24IS009', subject_id: 1, classes_held: 45, classes_attended: 34, concession_added: 0 }, // 75.56% (At-risk)
  { usn: '2SD24IS010', subject_id: 1, classes_held: 45, classes_attended: 42, concession_added: 0 },
  { usn: '2SD24IS011', subject_id: 1, classes_held: 45, classes_attended: 30, concession_added: 0 }, // 66.67% (Detained)
  { usn: '2SD24IS046', subject_id: 1, classes_held: 45, classes_attended: 33, concession_added: 0 }, // 73.33% (Detained without concession, approved for 2 classes)

  // Subject 2 (18CS52)
  { usn: '2SD24IS001', subject_id: 2, classes_held: 42, classes_attended: 38, concession_added: 0 },
  { usn: '2SD24IS002', subject_id: 2, classes_held: 42, classes_attended: 36, concession_added: 0 },
  { usn: '2SD24IS003', subject_id: 2, classes_held: 42, classes_attended: 33, concession_added: 0 },
  { usn: '2SD24IS004', subject_id: 2, classes_held: 42, classes_attended: 34, concession_added: 0 },
  { usn: '2SD24IS005', subject_id: 2, classes_held: 42, classes_attended: 35, concession_added: 0 },
  { usn: '2SD24IS006', subject_id: 2, classes_held: 42, classes_attended: 37, concession_added: 2 },
  { usn: '2SD24IS007', subject_id: 2, classes_held: 42, classes_attended: 32, concession_added: 0 },
  { usn: '2SD24IS008', subject_id: 2, classes_held: 42, classes_attended: 35, concession_added: 0 },
  { usn: '2SD24IS009', subject_id: 2, classes_held: 42, classes_attended: 36, concession_added: 0 },
  { usn: '2SD24IS010', subject_id: 2, classes_held: 42, classes_attended: 40, concession_added: 0 },
  { usn: '2SD24IS011', subject_id: 2, classes_held: 42, classes_attended: 31, concession_added: 0 },
  { usn: '2SD24IS046', subject_id: 2, classes_held: 42, classes_attended: 38, concession_added: 0 }
];

// Initial CIE marks
const initialCieMarks = [
  { usn: '2SD24IS001', subject_id: 1, ia1: 44, ia2: 46, ia3: 42, cta: 18 },
  { usn: '2SD24IS002', subject_id: 1, ia1: 38, ia2: 42, ia3: 40, cta: 17 },
  { usn: '2SD24IS003', subject_id: 1, ia1: 35, ia2: 36, ia3: 32, cta: 15 },
  { usn: '2SD24IS004', subject_id: 1, ia1: 28, ia2: 30, ia3: 26, cta: 14 },
  { usn: '2SD24IS005', subject_id: 1, ia1: 32, ia2: 34, ia3: 30, cta: 14 },
  { usn: '2SD24IS006', subject_id: 1, ia1: 45, ia2: 48, ia3: 46, cta: 19 },
  { usn: '2SD24IS007', subject_id: 1, ia1: 20, ia2: 18, ia3: 22, cta: 10 }, // Low CIE: ((22+20)*0.3) + 10 = 22.6 (At-risk)
  { usn: '2SD24IS008', subject_id: 1, ia1: 36, ia2: 38, ia3: 34, cta: 16 },
  { usn: '2SD24IS009', subject_id: 1, ia1: 18, ia2: 16, ia3: 15, cta: 8 },  // Detained in CIE: ((18+16)*0.3) + 8 = 18.2 < 20
  { usn: '2SD24IS010', subject_id: 1, ia1: 42, ia2: 44, ia3: 40, cta: 18 },
  { usn: '2SD24IS011', subject_id: 1, ia1: 22, ia2: 24, ia3: 20, cta: 11 }, // ((24+22)*0.3)+11 = 24.8 (At-risk)
  { usn: '2SD24IS046', subject_id: 1, ia1: 40, ia2: 42, ia3: 38, cta: 17 },

  // Subject 2 (18CS52)
  { usn: '2SD24IS001', subject_id: 2, ia1: 42, ia2: 45, ia3: 44, cta: 18 },
  { usn: '2SD24IS002', subject_id: 2, ia1: 39, ia2: 41, ia3: 40, cta: 17 },
  { usn: '2SD24IS003', subject_id: 2, ia1: 34, ia2: 35, ia3: 33, cta: 15 },
  { usn: '2SD24IS004', subject_id: 2, ia1: 31, ia2: 33, ia3: 29, cta: 15 },
  { usn: '2SD24IS005', subject_id: 2, ia1: 30, ia2: 32, ia3: 28, cta: 14 },
  { usn: '2SD24IS006', subject_id: 2, ia1: 44, ia2: 46, ia3: 45, cta: 19 },
  { usn: '2SD24IS007', subject_id: 2, ia1: 25, ia2: 26, ia3: 24, cta: 12 },
  { usn: '2SD24IS008', subject_id: 2, ia1: 38, ia2: 37, ia3: 39, cta: 17 },
  { usn: '2SD24IS009', subject_id: 2, ia1: 28, ia2: 30, ia3: 26, cta: 13 },
  { usn: '2SD24IS010', subject_id: 2, ia1: 41, ia2: 43, ia3: 42, cta: 18 },
  { usn: '2SD24IS011', subject_id: 2, ia1: 26, ia2: 28, ia3: 25, cta: 13 },
  { usn: '2SD24IS046', subject_id: 2, ia1: 43, ia2: 44, ia3: 41, cta: 18 }
];

// Initial Concession Requests
const initialConcessions = [
  {
    request_id: 101,
    usn: '2SD24IS005',
    student_name: 'Eshwar Prasad',
    subject_id: 1,
    course_code: '18CS51',
    course_name: 'Computer Networks and Security',
    from_date: '2026-10-01',
    to_date: '2026-10-03',
    reason: 'Hospitalized with Dengue Fever. Doctor advised 3 days complete bed rest.',
    certificate_path: '/uploads/certificates/cert_2SD24IS005_101.pdf',
    status: 'Approved',
    decision_reason: 'Approved on verified medical grounds by HOD.',
    classes_to_add: 3,
    reviewed_at: '2026-10-05T10:30:00Z',
    created_at: '2026-10-04T08:15:00Z'
  },
  {
    request_id: 102,
    usn: '2SD24IS046',
    student_name: 'Shriya Daddikar',
    subject_id: 1,
    course_code: '18CS51',
    course_name: 'Computer Networks and Security',
    from_date: '2026-10-10',
    to_date: '2026-10-12',
    reason: 'Acute gastroenteritis and dehydration. Outpatient treatment under SDM Hospital.',
    certificate_path: '/uploads/certificates/cert_2SD24IS046_102.pdf',
    status: 'Approved',
    decision_reason: 'Doctor slip and prescriptions verified. Approved by HOD.',
    classes_to_add: 2,
    reviewed_at: '2026-10-14T11:00:00Z',
    created_at: '2026-10-13T09:40:00Z'
  },
  {
    request_id: 103,
    usn: '2SD24IS006',
    student_name: 'Farhan Akhtar',
    subject_id: 2,
    course_code: '18CS52',
    course_name: 'Database Management Systems',
    from_date: '2026-10-05',
    to_date: '2026-10-07',
    reason: 'Severe migraine and fever.',
    certificate_path: '/uploads/certificates/cert_2SD24IS006_103.pdf',
    status: 'Attendance Updated',
    decision_reason: 'Approved by HOD. Concession credited to attendance record.',
    classes_to_add: 2,
    reviewed_at: '2026-10-08T14:20:00Z',
    created_at: '2026-10-07T16:00:00Z'
  },
  {
    request_id: 104,
    usn: '2SD24IS007',
    student_name: 'Gautam Rao',
    subject_id: 1,
    course_code: '18CS51',
    course_name: 'Computer Networks and Security',
    from_date: '2026-10-15',
    to_date: '2026-10-17',
    reason: 'Mild headache.',
    certificate_path: '/uploads/certificates/cert_2SD24IS007_104.pdf',
    status: 'Rejected',
    decision_reason: 'Medical certificate lacking doctor registration number & stamp. Ineligible for concession.',
    classes_to_add: 0,
    reviewed_at: '2026-10-18T09:10:00Z',
    created_at: '2026-10-17T11:00:00Z'
  },
  {
    request_id: 105,
    usn: '2SD24IS008',
    student_name: 'Harshitha K',
    subject_id: 1,
    course_code: '18CS51',
    course_name: 'Computer Networks and Security',
    from_date: '2026-10-20',
    to_date: '2026-10-22',
    reason: 'Typhoid recovery follow-up.',
    certificate_path: '/uploads/certificates/cert_2SD24IS008_105.pdf',
    status: 'Pending',
    decision_reason: null,
    classes_to_add: 0,
    reviewed_at: null,
    created_at: '2026-10-23T15:30:00Z'
  }
];

const initialMentoringRecords = [
  {
    id: 1,
    mentor_faculty_id: 'FAC-01',
    student_usn: '2SD24IS001',
    remarks: 'Consistent academic performance. Recommended advanced certification in Cloud Architectures and preparing for GATE.',
    action_points: 'Complete Mini Project proposal by next week; review Distributed Systems module.',
    meeting_date: '2026-10-15',
    created_at: '2026-10-15T10:30:00Z'
  },
  {
    id: 2,
    mentor_faculty_id: 'FAC-01',
    student_usn: '2SD24IS004',
    remarks: 'Attendance has dipped close to 75% due to sports commitments. Advised strict adherence to class timings.',
    action_points: 'Maintain 100% attendance in upcoming 3 weeks; collect class notes from classmates.',
    meeting_date: '2026-10-22',
    created_at: '2026-10-22T11:15:00Z'
  },
  {
    id: 3,
    mentor_faculty_id: 'FAC-01',
    student_usn: '2SD24IS005',
    remarks: 'Critical counseling session regarding detention threshold. Advised remedial coaching and daily attendance tracking.',
    action_points: 'Attend daily remedial hour; complete backlogged lab exercises; parents informed.',
    meeting_date: '2026-11-02',
    created_at: '2026-11-02T14:00:00Z'
  },
  {
    id: 4,
    mentor_faculty_id: 'FAC-01',
    student_usn: '2SD24IS046',
    remarks: 'Reviewed medical leave documentation. Concession granted by HOD; advised to cover missed practicals.',
    action_points: 'Submit laboratory observation writeups to instructor by end of week.',
    meeting_date: '2026-11-06',
    created_at: '2026-11-06T09:45:00Z'
  }
];

const initialTimetableEntries = [
  {
    entry_id: 1,
    semester: 5,
    section: 'A',
    subject_id: 1,
    subject_code: '18CS51',
    subject_name: 'Computer Networks and Security',
    faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav',
    day_of_week: 'Monday',
    time_slot: '09:00 - 10:00',
    start_time: '09:00',
    end_time: '10:00',
    room_number: 'LH-201',
    academic_year: '2026-2027',
    is_published: true
  },
  {
    entry_id: 2,
    semester: 5,
    section: 'A',
    subject_id: 2,
    subject_code: '18CS52',
    subject_name: 'Database Management Systems',
    faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav',
    day_of_week: 'Monday',
    time_slot: '11:15 - 12:15',
    start_time: '11:15',
    end_time: '12:15',
    room_number: 'CS-Lab 1',
    academic_year: '2026-2027',
    is_published: true
  },
  {
    entry_id: 3,
    semester: 5,
    section: 'A',
    subject_id: 1,
    subject_code: '18CS51',
    subject_name: 'Computer Networks and Security',
    faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav',
    day_of_week: 'Tuesday',
    time_slot: '10:00 - 11:00',
    start_time: '10:00',
    end_time: '11:00',
    room_number: 'LH-201',
    academic_year: '2026-2027',
    is_published: true
  },
  {
    entry_id: 4,
    semester: 5,
    section: 'A',
    subject_id: 2,
    subject_code: '18CS52',
    subject_name: 'Database Management Systems',
    faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav',
    day_of_week: 'Wednesday',
    time_slot: '09:00 - 10:00',
    start_time: '09:00',
    end_time: '10:00',
    room_number: 'LH-202',
    academic_year: '2026-2027',
    is_published: true
  },
  {
    entry_id: 5,
    semester: 5,
    section: 'A',
    subject_id: 1,
    subject_code: '18CS51',
    subject_name: 'Computer Networks and Security',
    faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav',
    day_of_week: 'Thursday',
    time_slot: '11:15 - 12:15',
    start_time: '11:15',
    end_time: '12:15',
    room_number: 'LH-201',
    academic_year: '2026-2027',
    is_published: true
  },
  {
    entry_id: 6,
    semester: 5,
    section: 'A',
    subject_id: 2,
    subject_code: '18CS52',
    subject_name: 'Database Management Systems',
    faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav',
    day_of_week: 'Friday',
    time_slot: '10:00 - 11:00',
    start_time: '10:00',
    end_time: '11:00',
    room_number: 'LH-202',
    academic_year: '2026-2027',
    is_published: true
  },
  {
    entry_id: 7,
    semester: 5,
    section: 'A',
    subject_id: 1,
    subject_code: '18CS51',
    subject_name: 'Tutorial & Mentoring Hour',
    faculty_id: 'FAC-01',
    faculty_name: 'Dr. Varsha S. Jadhav',
    day_of_week: 'Saturday',
    time_slot: '09:00 - 10:00',
    start_time: '09:00',
    end_time: '10:00',
    room_number: 'LH-201',
    academic_year: '2026-2027',
    is_published: true
  },
  {
    entry_id: 8,
    semester: 5,
    section: 'B',
    subject_id: 3,
    subject_code: '18CS53',
    subject_name: 'Principles of Artificial Intelligence',
    faculty_id: 'FAC-02',
    faculty_name: 'Prof. Rajesh M.',
    day_of_week: 'Monday',
    time_slot: '10:00 - 11:00',
    start_time: '10:00',
    end_time: '11:00',
    room_number: 'LH-105',
    academic_year: '2026-2027',
    is_published: true
  }
];

// Phase 3: Department Tasks
const initialTasks = [
  {
    task_id: 1,
    title: 'NAAC Criteria 2 Documentation Compilation',
    description: 'Compile student-centric learning methods, mentor records, and experiential learning evidence for ISE department.',
    assigned_faculty_id: 'FAC-01',
    priority: 'High',
    deadline: '2026-11-20',
    status: 'In Progress',
    action_item_id: 1,
    created_at: '2026-11-01T10:00:00.000Z'
  },
  {
    task_id: 2,
    title: 'CIE-1 Result Analysis and Detention List Preparation',
    description: 'Identify students scoring < 20 in CIE or < 75% attendance for 5th semester subjects and compile at-risk list.',
    assigned_faculty_id: 'FAC-01',
    priority: 'High',
    deadline: '2026-11-15',
    status: 'Correction Required',
    action_item_id: 2,
    created_at: '2026-11-03T11:30:00.000Z'
  },
  {
    task_id: 3,
    title: 'Internal Lab Exam Schedule Formulation',
    description: 'Coordinate with lab instructors to finalize batches and lab dates for DBMS and CN labs.',
    assigned_faculty_id: 'FAC-01',
    priority: 'Medium',
    deadline: '2026-11-25',
    status: 'Assigned',
    action_item_id: null,
    created_at: '2026-11-10T09:15:00.000Z'
  },
  {
    task_id: 4,
    title: 'Industry Guest Lecture Coordination',
    description: 'Invite speaker from Infosys for 7th sem Cloud Computing session.',
    assigned_faculty_id: 'FAC-02',
    priority: 'Low',
    deadline: '2026-11-30',
    status: 'Assigned',
    action_item_id: 3,
    created_at: '2026-11-05T12:00:00.000Z'
  }
];

// Phase 3: Task Submissions
const initialTaskSubmissions = [
  {
    submission_id: 1,
    task_id: 2,
    remarks: 'First draft of CIE-1 analysis submitted.',
    attachment_path: 'uploads/tasks/cie1_analysis.pdf',
    reviewer_comment: 'Please include the attendance concession adjustments before finalizing.',
    decision: 'Correction Required',
    submitted_at: '2026-11-08T14:20:00.000Z'
  }
];

// Phase 3: Meetings (MoM)
const initialMeetings = [
  {
    meeting_id: 1,
    title: 'Department Academic Review & NAAC Preparedness',
    meeting_date: '2026-11-05',
    venue: 'ISE Department Seminar Hall',
    attendees: 'Dr. Jagadeesh D. Pujari (HOD), Dr. Varsha S. Jadhav, Prof. Rajesh M., Dr. Santosh K.',
    agenda: '1. Review of CIE-1 marks & attendance thresholds\n2. Status of NAAC Criteria 2 files\n3. Mentor-Mentee session progress',
    minutes: 'The HOD emphasized that faculty must strictly monitor students falling below 75% attendance. Concession requests must be validated against approved medical proof. NAAC Criterion 2 documentation needs to be completed by Nov 20.',
    decisions: 'All faculty must update the eligibility dashboard weekly. Detention notices to be dispatched to guardians for at-risk students.',
    created_by: 1,
    created_at: '2026-11-05T11:30:00.000Z'
  },
  {
    meeting_id: 2,
    title: 'Faculty Development & Curriculum Planning',
    meeting_date: '2026-10-20',
    venue: 'Conference Room 2',
    attendees: 'Dr. Jagadeesh D. Pujari, Dr. Varsha S. Jadhav, Prof. Rajesh M.',
    agenda: '1. FDP nominations for winter vacation\n2. Elective choices for upcoming semester\n3. Procurement of networking hardware',
    minutes: 'Discussed state-of-the-art tools for the networks lab. Faculty members were encouraged to register for ATAL FDPs.',
    decisions: 'Approval granted to procure 10 new Cisco switches. Dr. Varsha assigned to compile networking syllabus updates.',
    created_by: 1,
    created_at: '2026-10-20T12:00:00.000Z'
  }
];

// Phase 3: MoM Action Items
const initialActionItems = [
  {
    action_item_id: 1,
    meeting_id: 1,
    meeting_title: 'Department Academic Review & NAAC Preparedness',
    meeting_date: '2026-11-05',
    description: 'Submit compiled evidence for Experiential Learning (Criterion 2.3.1) with student feedback.',
    responsible_faculty_id: 'FAC-01',
    deadline: '2026-11-20',
    status: 'In Progress',
    converted_to_task: true,
    linked_task_id: 1
  },
  {
    action_item_id: 2,
    meeting_id: 1,
    meeting_title: 'Department Academic Review & NAAC Preparedness',
    meeting_date: '2026-11-05',
    description: 'Prepare list of detained and at-risk students for remedial classes.',
    responsible_faculty_id: 'FAC-01',
    deadline: '2026-11-15',
    status: 'Pending',
    converted_to_task: true,
    linked_task_id: 2
  },
  {
    action_item_id: 3,
    meeting_id: 1,
    meeting_title: 'Department Academic Review & NAAC Preparedness',
    meeting_date: '2026-11-05',
    description: 'Coordinate industry webinar on Cloud Native DevOps.',
    responsible_faculty_id: 'FAC-02',
    deadline: '2026-11-30',
    status: 'Pending',
    converted_to_task: true,
    linked_task_id: 4
  }
];

// Phase 3: Faculty Documents Repository
const initialDocuments = [
  {
    document_id: 1,
    faculty_id: 'FAC-01',
    title: '18CS51 Computer Networks Course Lesson Plan',
    category: 'Academic',
    file_path: 'uploads/documents/lesson_plan_18cs51.pdf',
    file_size_bytes: 524288,
    upload_date: '2026-10-10T09:30:00.000Z'
  },
  {
    document_id: 2,
    faculty_id: 'FAC-01',
    title: 'IEEE Transactions Paper on IoT Security',
    category: 'Research',
    file_path: 'uploads/documents/ieee_iot_security.pdf',
    file_size_bytes: 1450000,
    upload_date: '2026-10-18T14:15:00.000Z'
  },
  {
    document_id: 3,
    faculty_id: 'FAC-01',
    title: 'AICTE ATAL FDP Completion Certificate - AI & Cyber Security',
    category: 'Certificates',
    file_path: 'uploads/documents/atal_certificate_2026.pdf',
    file_size_bytes: 820000,
    upload_date: '2026-11-02T16:00:00.000Z'
  },
  {
    document_id: 4,
    faculty_id: 'FAC-02',
    title: '18CS53 Principles of AI Lab Manual',
    category: 'Academic',
    file_path: 'uploads/documents/ai_lab_manual.pdf',
    file_size_bytes: 1200000,
    upload_date: '2026-10-12T11:00:00.000Z'
  }
];

// Phase 3: Department Announcements
const initialAnnouncements = [
  {
    announcement_id: 1,
    title: 'Urgent: CIE-1 Eligibility Thresholds & Concession Deadline',
    message: 'All faculty members are requested to complete CIE-1 marks entry and apply all approved medical concessions by November 15th. Detention status calculations will be finalized for parent notification.',
    target_audience: 'Faculty',
    priority: 'High',
    published_by: 1,
    published_by_name: 'Dr. Jagadeesh D. Pujari (HOD)',
    published_at: '2026-11-10T09:00:00.000Z',
    is_pinned: true,
    status: 'Active'
  },
  {
    announcement_id: 2,
    title: 'Submission of Research Grants (VGST / DST) Proposals',
    message: 'Call for proposals for Karnataka VGST seed grants 2026-27 is open. Interested faculty can contact the R&D coordinator.',
    target_audience: 'Faculty',
    priority: 'Medium',
    published_by: 1,
    published_by_name: 'Dr. Jagadeesh D. Pujari (HOD)',
    published_at: '2026-11-08T15:30:00.000Z',
    is_pinned: false,
    status: 'Active'
  },
  {
    announcement_id: 3,
    title: 'Annual Department Technical Symposium - Catalyst 2026',
    message: 'The annual ISE tech symposium Catalyst 2026 is scheduled for Dec 1-2. Committees have been formed and student registrations are live.',
    target_audience: 'All',
    priority: 'Medium',
    published_by: 1,
    published_by_name: 'Dr. Jagadeesh D. Pujari (HOD)',
    published_at: '2026-11-02T10:00:00.000Z',
    is_pinned: false,
    status: 'Active'
  }
];

class FacultyMockStore {
  constructor() {
    this.subjects = JSON.parse(JSON.stringify(initialSubjects));
    this.students = JSON.parse(JSON.stringify(initialStudents));
    this.attendance = JSON.parse(JSON.stringify(initialAttendance));
    this.cieMarks = JSON.parse(JSON.stringify(initialCieMarks));
    this.concessions = JSON.parse(JSON.stringify(initialConcessions));
    this.mentoringRecords = JSON.parse(JSON.stringify(initialMentoringRecords));
    this.timetable = JSON.parse(JSON.stringify(initialTimetableEntries));
    this.tasks = JSON.parse(JSON.stringify(initialTasks));
    this.taskSubmissions = JSON.parse(JSON.stringify(initialTaskSubmissions));
    this.meetings = JSON.parse(JSON.stringify(initialMeetings));
    this.actionItems = JSON.parse(JSON.stringify(initialActionItems));
    this.documents = JSON.parse(JSON.stringify(initialDocuments));
    this.announcements = JSON.parse(JSON.stringify(initialAnnouncements));

    // Compute calculated_cie for all CIE items
    this.cieMarks.forEach(m => {
      m.calculated_cie = calculateCie(m.ia1, m.ia2, m.ia3, m.cta);
    });
  }

  // Resolve faculty ID from JWT user
  resolveFacultyId(userId, identifier) {
    if (identifier && identifier.startsWith('FAC-')) {
      return identifier;
    }
    if (String(userId) === '3' || String(identifier) === 'FAC-01') {
      return 'FAC-01';
    }
    return identifier || 'FAC-01';
  }

  // Check subject ownership
  checkOwnership(subjectId, facultyId, role) {
    const sId = parseInt(subjectId, 10);
    const subject = this.subjects.find(s => s.subject_id === sId);
    if (!subject) {
      return { allowed: false, reason: 'Subject not found', subject: null };
    }
    const r = (role || '').toLowerCase();
    if (r === 'hod' || r === 'admin') {
      return { allowed: true, subject };
    }
    if (subject.assigned_faculty_id !== facultyId) {
      return {
        allowed: false,
        reason: `Access denied: Subject ${subject.code} is assigned to ${subject.assigned_faculty_id}, not ${facultyId}.`,
        subject
      };
    }
    return { allowed: true, subject };
  }

  // Get subjects assigned to faculty
  getSubjectsForFaculty(facultyId, role) {
    const r = (role || '').toLowerCase();
    if (r === 'hod' || r === 'admin') {
      return this.subjects.map(s => this.enrichSubject(s));
    }
    return this.subjects
      .filter(s => s.assigned_faculty_id === facultyId)
      .map(s => this.enrichSubject(s));
  }

  enrichSubject(subject) {
    const enrolledStudents = this.students.filter(
      st => st.semester === subject.semester && st.section === subject.section
    );
    const subAttendance = this.attendance.filter(a => a.subject_id === subject.subject_id);
    const maxHeld = subAttendance.reduce((max, a) => Math.max(max, a.classes_held), 0);

    return {
      ...subject,
      student_count: enrolledStudents.length,
      classes_held: maxHeld || 45
    };
  }

  // Get students for subject
  getStudentsForSubject(subjectId) {
    const sId = parseInt(subjectId, 10);
    const subject = this.subjects.find(s => s.subject_id === sId);
    if (!subject) return [];
    return this.students.filter(
      st => st.semester === subject.semester && st.section === subject.section
    );
  }

  // Get attendance roster with eligibility
  getAttendanceRoster(subjectId) {
    const sId = parseInt(subjectId, 10);
    const subject = this.subjects.find(s => s.subject_id === sId);
    if (!subject) return null;

    const students = this.getStudentsForSubject(sId);
    const studentData = students.map(st => {
      let att = this.attendance.find(a => a.usn === st.usn && a.subject_id === sId);
      if (!att) {
        att = { usn: st.usn, subject_id: sId, classes_held: 0, classes_attended: 0, concession_added: 0 };
        this.attendance.push(att);
      }
      const pct = calculateAttendancePercentage(att.classes_held, att.classes_attended, att.concession_added);
      const buffer = calculateAttendanceBuffer(att.classes_held, att.classes_attended, att.concession_added);

      let cie = this.cieMarks.find(m => m.usn === st.usn && m.subject_id === sId);
      const calculatedCie = cie ? calculateCie(cie.ia1, cie.ia2, cie.ia3, cie.cta) : 0;
      const eligibilityStatus = classifyEligibility(pct, calculatedCie);

      let riskFlag = 'Eligible';
      if (eligibilityStatus !== 'Eligible') {
        riskFlag = 'Detained';
      } else if (pct < 80 || calculatedCie < 25) {
        riskFlag = 'At-Risk';
      }

      return {
        usn: st.usn,
        student_name: st.name,
        email: st.email,
        semester: st.semester,
        section: st.section,
        classes_held: att.classes_held,
        classes_attended: att.classes_attended,
        concession_added: att.concession_added,
        effective_attended: att.classes_attended + att.concession_added,
        attendance_percentage: pct,
        classes_needed: buffer.classesNeeded,
        can_miss: buffer.canMiss,
        calculated_cie: calculatedCie,
        eligibility_status: eligibilityStatus,
        risk_flag: riskFlag
      };
    });

    return {
      subject,
      students: studentData
    };
  }

  // Save batch attendance
  saveBatchAttendance(subjectId, records) {
    const sId = parseInt(subjectId, 10);
    const updated = [];

    records.forEach(rec => {
      const idx = this.attendance.findIndex(a => a.usn === rec.usn && a.subject_id === sId);
      const held = Math.max(0, parseInt(rec.classes_held, 10) || 0);
      const attended = Math.max(0, parseInt(rec.classes_attended, 10) || 0);
      const conc = rec.concession_added !== undefined ? parseInt(rec.concession_added, 10) : (idx >= 0 ? this.attendance[idx].concession_added : 0);

      const entry = {
        usn: rec.usn,
        subject_id: sId,
        classes_held: held,
        classes_attended: Math.min(held, attended),
        concession_added: conc
      };

      if (idx >= 0) {
        this.attendance[idx] = entry;
      } else {
        this.attendance.push(entry);
      }
      updated.push(entry);
    });

    return updated;
  }

  // Update single student attendance
  updateStudentAttendance(subjectId, usn, data) {
    const sId = parseInt(subjectId, 10);
    const idx = this.attendance.findIndex(a => a.usn === usn && a.subject_id === sId);
    const held = Math.max(0, parseInt(data.classes_held, 10) || 0);
    const attended = Math.max(0, parseInt(data.classes_attended, 10) || 0);
    const conc = data.concession_added !== undefined ? parseInt(data.concession_added, 10) : (idx >= 0 ? this.attendance[idx].concession_added : 0);

    const entry = {
      usn,
      subject_id: sId,
      classes_held: held,
      classes_attended: Math.min(held, attended),
      concession_added: conc
    };

    if (idx >= 0) {
      this.attendance[idx] = entry;
    } else {
      this.attendance.push(entry);
    }
    return entry;
  }

  // Get CIE marks roster
  getCieRoster(subjectId) {
    const sId = parseInt(subjectId, 10);
    const subject = this.subjects.find(s => s.subject_id === sId);
    if (!subject) return null;

    const students = this.getStudentsForSubject(sId);
    const studentData = students.map(st => {
      let cie = this.cieMarks.find(m => m.usn === st.usn && m.subject_id === sId);
      if (!cie) {
        cie = { usn: st.usn, subject_id: sId, ia1: 0, ia2: 0, ia3: 0, cta: 0, calculated_cie: 0 };
        this.cieMarks.push(cie);
      }
      const calculatedCie = calculateCie(cie.ia1, cie.ia2, cie.ia3, cie.cta);
      cie.calculated_cie = calculatedCie;

      let att = this.attendance.find(a => a.usn === st.usn && a.subject_id === sId);
      const pct = att ? calculateAttendancePercentage(att.classes_held, att.classes_attended, att.concession_added) : 0;
      const eligibilityStatus = classifyEligibility(pct, calculatedCie);

      return {
        usn: st.usn,
        student_name: st.name,
        email: st.email,
        semester: st.semester,
        section: st.section,
        ia1: Number(cie.ia1) || 0,
        ia2: Number(cie.ia2) || 0,
        ia3: Number(cie.ia3) || 0,
        cta: Number(cie.cta) || 0,
        calculated_cie: calculatedCie,
        attendance_percentage: pct,
        eligibility_status: eligibilityStatus
      };
    });

    return {
      subject,
      students: studentData
    };
  }

  // Save batch CIE marks
  saveBatchCie(subjectId, records) {
    const sId = parseInt(subjectId, 10);
    const updated = [];

    records.forEach(rec => {
      const idx = this.cieMarks.findIndex(m => m.usn === rec.usn && m.subject_id === sId);
      const ia1 = Math.max(0, Math.min(50, parseFloat(rec.ia1) || 0));
      const ia2 = Math.max(0, Math.min(50, parseFloat(rec.ia2) || 0));
      const ia3 = Math.max(0, Math.min(50, parseFloat(rec.ia3) || 0));
      const cta = Math.max(0, Math.min(20, parseFloat(rec.cta) || 0));
      const calculated_cie = calculateCie(ia1, ia2, ia3, cta);

      const entry = {
        usn: rec.usn,
        subject_id: sId,
        ia1,
        ia2,
        ia3,
        cta,
        calculated_cie
      };

      if (idx >= 0) {
        this.cieMarks[idx] = entry;
      } else {
        this.cieMarks.push(entry);
      }
      updated.push(entry);
    });

    return updated;
  }

  // Update single student CIE marks
  updateStudentCie(subjectId, usn, data) {
    const sId = parseInt(subjectId, 10);
    const idx = this.cieMarks.findIndex(m => m.usn === usn && m.subject_id === sId);
    const ia1 = Math.max(0, Math.min(50, parseFloat(data.ia1) || 0));
    const ia2 = Math.max(0, Math.min(50, parseFloat(data.ia2) || 0));
    const ia3 = Math.max(0, Math.min(50, parseFloat(data.ia3) || 0));
    const cta = Math.max(0, Math.min(20, parseFloat(data.cta) || 0));
    const calculated_cie = calculateCie(ia1, ia2, ia3, cta);

    const entry = {
      usn,
      subject_id: sId,
      ia1,
      ia2,
      ia3,
      cta,
      calculated_cie
    };

    if (idx >= 0) {
      this.cieMarks[idx] = entry;
    } else {
      this.cieMarks.push(entry);
    }
    return entry;
  }

  // Get full eligibility report for subject
  getEligibilityForSubject(subjectId) {
    return this.getAttendanceRoster(subjectId);
  }

  // Get all at-risk students for faculty
  getAtRiskStudentsForFaculty(facultyId, role) {
    const assigned = this.getSubjectsForFaculty(facultyId, role);
    const atRiskList = [];

    assigned.forEach(sub => {
      const roster = this.getAttendanceRoster(sub.subject_id);
      if (roster && roster.students) {
        roster.students.forEach(st => {
          if (st.risk_flag === 'At-Risk' || st.risk_flag === 'Detained') {
            atRiskList.push({
              ...st,
              subject_id: sub.subject_id,
              subject_code: sub.code,
              subject_name: sub.name
            });
          }
        });
      }
    });

    return atRiskList;
  }

  // Get concessions for faculty
  getConcessionsForFaculty(facultyId, role) {
    const assigned = this.getSubjectsForFaculty(facultyId, role);
    const subjectIds = assigned.map(s => s.subject_id);

    const r = (role || '').toLowerCase();
    if (r === 'hod' || r === 'admin') {
      return this.concessions;
    }

    return this.concessions.filter(c => subjectIds.includes(c.subject_id));
  }

  // Get concession by ID
  getConcessionById(requestId) {
    const rId = parseInt(requestId, 10);
    return this.concessions.find(c => c.request_id === rId);
  }

  // Apply approved concession to student attendance
  applyConcession(requestId, userIdentifier = 'FACULTY') {
    const rId = parseInt(requestId, 10);
    const concession = this.concessions.find(c => c.request_id === rId);

    if (!concession) {
      throw new Error('Concession request not found');
    }

    // Guardrail: Must be Approved by HOD
    if (concession.status.toUpperCase() !== 'APPROVED') {
      throw new Error(`Cannot apply concession: status is '${concession.status}', must be 'Approved' by HOD.`);
    }

    const { usn, subject_id, classes_to_add } = concession;
    const toAdd = Math.max(1, parseInt(classes_to_add, 10) || 1);

    // Update attendance table: increment concession_added
    let att = this.attendance.find(a => a.usn === usn && a.subject_id === subject_id);
    if (!att) {
      att = { usn, subject_id, classes_held: 45, classes_attended: 30, concession_added: 0 };
      this.attendance.push(att);
    }

    att.concession_added = (att.concession_added || 0) + toAdd;

    // Mark concession as 'Attendance Updated'
    concession.status = 'Attendance Updated';
    concession.updated_at = new Date().toISOString();

    const newPct = calculateAttendancePercentage(att.classes_held, att.classes_attended, att.concession_added);
    const cie = this.cieMarks.find(m => m.usn === usn && m.subject_id === subject_id);
    const calculatedCie = cie ? cie.calculated_cie : 0;
    const newEligibility = classifyEligibility(newPct, calculatedCie);

    return {
      success: true,
      concession,
      attendance: att,
      new_attendance_percentage: newPct,
      new_eligibility_status: newEligibility,
      classes_added: toAdd
    };
  }

  // ============================================================
  // Member 2 - Phase 2: Mentoring & Timetable Methods
  // ============================================================

  // Check mentee assignment ownership
  checkMenteeOwnership(facultyId, usn, role) {
    const student = this.students.find(s => s.usn.toUpperCase() === usn.toUpperCase());
    if (!student) {
      return { allowed: false, reason: `Student with USN '${usn}' not found.`, student: null };
    }
    const r = (role || '').toLowerCase();
    if (r === 'hod' || r === 'admin') {
      return { allowed: true, student };
    }
    if (student.mentor_id !== facultyId) {
      return {
        allowed: false,
        reason: `Access denied: Student ${student.name} (${usn}) is assigned to mentor ${student.mentor_id || 'none'}, not ${facultyId}.`,
        student
      };
    }
    return { allowed: true, student };
  }

  // Get mentees assigned to faculty member
  getFacultyMentees(facultyId, role) {
    const r = (role || '').toLowerCase();
    let mentees = [];
    if (r === 'hod' || r === 'admin') {
      mentees = this.students.filter(s => s.mentor_id != null);
    } else {
      mentees = this.students.filter(s => s.mentor_id === facultyId);
    }

    return mentees.map(st => {
      // Calculate overall attendance and CIE across enrolled subjects
      const studentAtt = this.attendance.filter(a => a.usn === st.usn);
      const studentCie = this.cieMarks.filter(c => c.usn === st.usn);

      let totalPct = 0;
      let countAtt = 0;
      let detainedCount = 0;

      studentAtt.forEach(a => {
        if (a.classes_held > 0) {
          const pct = ((a.classes_attended + (a.concession_added || 0)) / a.classes_held) * 100;
          totalPct += pct;
          countAtt++;
          if (pct < 75) detainedCount++;
        }
      });

      let totalCie = 0;
      let countCie = 0;
      studentCie.forEach(c => {
        const val = c.calculated_cie || calculateCie(c.ia1, c.ia2, c.ia3, c.cta);
        totalCie += val;
        countCie++;
        if (val < 20) detainedCount++;
      });

      const avgAtt = countAtt > 0 ? Math.round((totalPct / countAtt) * 10) / 10 : 0;
      const avgCie = countCie > 0 ? Math.round((totalCie / countCie) * 10) / 10 : 0;

      let riskFlag = 'Eligible';
      if (detainedCount > 0) {
        riskFlag = 'Detained';
      } else if (avgAtt < 80 || avgCie < 25) {
        riskFlag = 'At-Risk';
      }

      // Mentoring interactions
      const logs = this.mentoringRecords
        .filter(m => m.student_usn.toUpperCase() === st.usn.toUpperCase())
        .sort((a, b) => new Date(b.meeting_date || b.created_at) - new Date(a.meeting_date || a.created_at));

      const lastMeeting = logs.length > 0 ? logs[0].meeting_date : null;

      return {
        usn: st.usn,
        student_name: st.name,
        email: st.email,
        phone: st.phone || '+91 98765 00000',
        guardian_name: st.guardian_name || 'Parent / Guardian',
        guardian_phone: st.guardian_phone || '+91 98765 11111',
        semester: st.semester,
        section: st.section,
        mentor_id: st.mentor_id,
        status: st.status || 'Active',
        overall_attendance: avgAtt,
        overall_cie: avgCie,
        detained_subjects_count: detainedCount,
        risk_flag: riskFlag,
        last_meeting_date: lastMeeting,
        total_sessions: logs.length
      };
    });
  }

  // Get detailed mentee profile (including course breakdown and history)
  getMenteeProfile(facultyId, usn, role) {
    const ownership = this.checkMenteeOwnership(facultyId, usn, role);
    if (!ownership.allowed) {
      throw new Error(ownership.reason);
    }
    const student = ownership.student;

    // Get subjects for student semester & section
    const enrolledSubjects = this.subjects.filter(
      s => s.semester === student.semester && s.section === student.section
    );

    const subjectBreakdown = enrolledSubjects.map(sub => {
      const att = this.attendance.find(a => a.usn === student.usn && a.subject_id === sub.subject_id) || {
        classes_held: 45,
        classes_attended: 0,
        concession_added: 0
      };
      const cie = this.cieMarks.find(c => c.usn === student.usn && c.subject_id === sub.subject_id) || {
        ia1: 0, ia2: 0, ia3: 0, cta: 0, calculated_cie: 0
      };

      const pct = calculateAttendancePercentage(att.classes_held, att.classes_attended, att.concession_added);
      const cieVal = cie.calculated_cie || calculateCie(cie.ia1, cie.ia2, cie.ia3, cie.cta);
      const elStatus = classifyEligibility(pct, cieVal);

      return {
        subject_id: sub.subject_id,
        course_code: sub.code,
        course_name: sub.name,
        faculty_name: sub.faculty_name,
        classes_held: att.classes_held,
        classes_attended: att.classes_attended,
        concession_added: att.concession_added,
        attendance_percentage: pct,
        ia1: cie.ia1,
        ia2: cie.ia2,
        ia3: cie.ia3,
        cta: cie.cta,
        calculated_cie: cieVal,
        eligibility_status: elStatus
      };
    });

    const history = this.getMenteeHistory(facultyId, usn, role);

    const mentorName = student.mentor_id === 'FAC-01' ? 'Dr. Varsha S. Jadhav' : (student.mentor_id === 'FAC-02' ? 'Prof. Rajesh M.' : 'Faculty Mentor');

    return {
      student: {
        usn: student.usn,
        name: student.name,
        email: student.email,
        phone: student.phone || '+91 98765 00000',
        guardian_name: student.guardian_name || 'Guardian',
        guardian_phone: student.guardian_phone || '+91 98765 11111',
        semester: student.semester,
        section: student.section,
        department: student.department || 'Information Science and Engineering',
        status: student.status || 'Active',
        mentor_id: student.mentor_id,
        mentor_name: mentorName
      },
      academic_breakdown: subjectBreakdown,
      history
    };
  }

  // Add mentoring remark
  addMentoringRemark(facultyId, usn, payload, userIdentifier, role) {
    const ownership = this.checkMenteeOwnership(facultyId, usn, role);
    if (!ownership.allowed) {
      throw new Error(ownership.reason);
    }

    const { remarks, action_points, meeting_date } = payload;
    if (!remarks || !remarks.trim()) {
      throw new Error('Mentoring remarks are required and cannot be empty.');
    }

    const newId = this.mentoringRecords.length > 0
      ? Math.max(...this.mentoringRecords.map(m => m.id)) + 1
      : 1;

    const newRecord = {
      id: newId,
      mentor_faculty_id: facultyId,
      student_usn: ownership.student.usn,
      remarks: remarks.trim(),
      action_points: (action_points || '').trim(),
      meeting_date: meeting_date || new Date().toISOString().split('T')[0],
      created_at: new Date().toISOString()
    };

    this.mentoringRecords.unshift(newRecord);

    return {
      success: true,
      message: 'Mentoring remark recorded successfully',
      record: newRecord
    };
  }

  // Get mentoring history
  getMenteeHistory(facultyId, usn, role) {
    const ownership = this.checkMenteeOwnership(facultyId, usn, role);
    if (!ownership.allowed) {
      throw new Error(ownership.reason);
    }

    return this.mentoringRecords
      .filter(m => m.student_usn.toUpperCase() === usn.toUpperCase())
      .sort((a, b) => new Date(b.meeting_date || b.created_at) - new Date(a.meeting_date || a.created_at));
  }

  // Get faculty timetable
  getFacultyTimetable(facultyId) {
    const entries = this.timetable.filter(
      t => t.faculty_id === facultyId || String(t.faculty_id) === String(facultyId)
    );

    const dayOrder = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };

    return entries.sort((a, b) => {
      const d1 = dayOrder[a.day_of_week] || 7;
      const d2 = dayOrder[b.day_of_week] || 7;
      if (d1 !== d2) return d1 - d2;
      return (a.start_time || a.time_slot).localeCompare(b.start_time || b.time_slot);
    });
  }

  // ============================================================================
  // Member 2 - Phase 3: Department Tasks
  // ============================================================================

  getFacultyTasks(facultyId, filters = {}, role = 'faculty') {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    let tasks = isHodOrAdmin
      ? [...this.tasks]
      : this.tasks.filter(t => t.assigned_faculty_id === facultyId);

    if (filters.status && filters.status !== 'ALL') {
      const s = filters.status.toLowerCase();
      tasks = tasks.filter(t => (t.status || '').toLowerCase() === s);
    }

    if (filters.priority && filters.priority !== 'ALL') {
      const p = filters.priority.toLowerCase();
      tasks = tasks.filter(t => (t.priority || '').toLowerCase() === p);
    }

    if (filters.search) {
      const term = filters.search.toLowerCase();
      tasks = tasks.filter(t => 
        (t.title && t.title.toLowerCase().includes(term)) ||
        (t.description && t.description.toLowerCase().includes(term))
      );
    }

    const todayStr = new Date().toISOString().split('T')[0];

    return tasks.map(t => {
      // Find latest submission
      const subs = this.taskSubmissions
        .filter(s => s.task_id === t.task_id)
        .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
      const latestSub = subs.length > 0 ? subs[0] : null;

      const isCompleted = ['Approved', 'Completed'].includes(t.status);
      const isOverdue = !isCompleted && t.deadline && t.deadline < todayStr;

      return {
        ...t,
        is_overdue: isOverdue,
        submission_id: latestSub ? latestSub.submission_id : null,
        latest_remarks: latestSub ? latestSub.remarks : null,
        attachment_path: latestSub ? latestSub.attachment_path : null,
        reviewer_comment: latestSub ? latestSub.reviewer_comment : null,
        decision: latestSub ? latestSub.decision : null,
        submitted_at: latestSub ? latestSub.submitted_at : null,
        submissions_count: subs.length
      };
    }).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }

  getTaskById(facultyId, taskId, role = 'faculty') {
    const id = parseInt(taskId, 10);
    const task = this.tasks.find(t => t.task_id === id);
    if (!task) return null;

    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (!isHodOrAdmin && task.assigned_faculty_id !== facultyId) {
      const err = new Error(`Access denied: Task #${id} is assigned to ${task.assigned_faculty_id}, not ${facultyId}.`);
      err.status = 403;
      throw err;
    }

    const subs = this.taskSubmissions
      .filter(s => s.task_id === id)
      .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));

    const todayStr = new Date().toISOString().split('T')[0];
    const isCompleted = ['Approved', 'Completed'].includes(task.status);
    const isOverdue = !isCompleted && task.deadline && task.deadline < todayStr;

    return {
      ...task,
      is_overdue: isOverdue,
      submissions: subs
    };
  }

  updateTaskStatus(facultyId, taskId, newStatus, role = 'faculty') {
    const id = parseInt(taskId, 10);
    const task = this.tasks.find(t => t.task_id === id);
    if (!task) {
      const err = new Error(`Task #${id} not found.`);
      err.status = 404;
      throw err;
    }

    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (!isHodOrAdmin && task.assigned_faculty_id !== facultyId) {
      const err = new Error(`Access denied: Task #${id} is assigned to ${task.assigned_faculty_id}, not ${facultyId}.`);
      err.status = 403;
      throw err;
    }

    // Status normalization
    let normalized = newStatus;
    if (typeof newStatus === 'string') {
      const s = newStatus.trim().toLowerCase();
      if (s === 'pending' || s === 'assigned') normalized = 'Assigned';
      else if (s === 'in_progress' || s === 'in progress') normalized = 'In Progress';
      else if (s === 'submitted') normalized = 'Submitted';
      else if (s === 'under_review' || s === 'under review') normalized = 'Under Review';
      else if (s === 'correction_required' || s === 'correction required') normalized = 'Correction Required';
      else if (s === 'approved') normalized = 'Approved';
      else if (s === 'completed' || s === 'done') normalized = 'Completed';
    }

    task.status = normalized;
    return task;
  }

  submitTaskDeliverable(facultyId, taskId, payload = {}, file = null, role = 'faculty') {
    const id = parseInt(taskId, 10);
    const task = this.tasks.find(t => t.task_id === id);
    if (!task) {
      const err = new Error(`Task #${id} not found.`);
      err.status = 404;
      throw err;
    }

    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (!isHodOrAdmin && task.assigned_faculty_id !== facultyId) {
      const err = new Error(`Access denied: Task #${id} is assigned to ${task.assigned_faculty_id}, not ${facultyId}.`);
      err.status = 403;
      throw err;
    }

    const newSubId = this.taskSubmissions.length > 0
      ? Math.max(...this.taskSubmissions.map(s => s.submission_id)) + 1
      : 1;

    let attachmentPath = null;
    if (file) {
      attachmentPath = file.path ? file.path.replace(/\\/g, '/') : `uploads/tasks/${file.filename || file.originalname}`;
    } else if (payload.attachment_path) {
      attachmentPath = payload.attachment_path;
    }

    const submission = {
      submission_id: newSubId,
      task_id: id,
      remarks: (payload.remarks || '').trim(),
      attachment_path: attachmentPath,
      reviewer_comment: null,
      decision: null,
      submitted_at: new Date().toISOString()
    };

    this.taskSubmissions.unshift(submission);
    task.status = 'Submitted';

    return {
      success: true,
      message: 'Task deliverable submitted successfully for review',
      submission,
      task
    };
  }

  getTaskSubmissions(facultyId, taskId, role = 'faculty') {
    const id = parseInt(taskId, 10);
    const task = this.tasks.find(t => t.task_id === id);
    if (!task) {
      const err = new Error(`Task #${id} not found.`);
      err.status = 404;
      throw err;
    }

    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (!isHodOrAdmin && task.assigned_faculty_id !== facultyId) {
      const err = new Error(`Access denied: Task #${id} is assigned to ${task.assigned_faculty_id}, not ${facultyId}.`);
      err.status = 403;
      throw err;
    }

    return this.taskSubmissions
      .filter(s => s.task_id === id)
      .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
  }

  // ============================================================================
  // Member 2 - Phase 3: Meetings & MoM Action Items
  // ============================================================================

  getFacultyMeetings(facultyId, role = 'faculty') {
    return this.meetings.map(m => {
      const mActionItems = this.actionItems.filter(ai => ai.meeting_id === m.meeting_id);
      const myActionItems = mActionItems.filter(ai => ai.responsible_faculty_id === facultyId);

      return {
        ...m,
        action_items_count: mActionItems.length,
        total_action_items: mActionItems.length,
        my_action_items_count: myActionItems.length
      };
    }).sort((a, b) => new Date(b.meeting_date) - new Date(a.meeting_date));
  }

  getMeetingById(facultyId, meetingId, role = 'faculty') {
    const id = parseInt(meetingId, 10);
    const meeting = this.meetings.find(m => m.meeting_id === id);
    if (!meeting) return null;

    const actionItems = this.actionItems
      .filter(ai => ai.meeting_id === id)
      .map(ai => {
        const linkedTask = ai.linked_task_id ? this.tasks.find(t => t.task_id === ai.linked_task_id) : null;
        return {
          ...ai,
          task_status: linkedTask ? linkedTask.status : null,
          task_priority: linkedTask ? linkedTask.priority : null
        };
      });

    return {
      ...meeting,
      action_items: actionItems
    };
  }

  getFacultyActionItems(facultyId, role = 'faculty') {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    const items = isHodOrAdmin
      ? [...this.actionItems]
      : this.actionItems.filter(ai => ai.responsible_faculty_id === facultyId);

    return items.map(ai => {
      const meeting = this.meetings.find(m => m.meeting_id === ai.meeting_id);
      const linkedTask = ai.linked_task_id ? this.tasks.find(t => t.task_id === ai.linked_task_id) : null;
      return {
        ...ai,
        meeting_title: meeting ? meeting.title : ai.meeting_title || 'Department Meeting',
        meeting_date: meeting ? meeting.meeting_date : ai.meeting_date,
        venue: meeting ? meeting.venue : null,
        linked_task: linkedTask
      };
    }).sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }

  updateActionItemStatus(facultyId, actionItemId, newStatus, role = 'faculty') {
    const id = parseInt(actionItemId, 10);
    const ai = this.actionItems.find(a => a.action_item_id === id);
    if (!ai) {
      const err = new Error(`Action item #${id} not found.`);
      err.status = 404;
      throw err;
    }

    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (!isHodOrAdmin && ai.responsible_faculty_id !== facultyId) {
      const err = new Error(`Access denied: Action item #${id} is assigned to ${ai.responsible_faculty_id}, not ${facultyId}.`);
      err.status = 403;
      throw err;
    }

    // Status normalization: 'Pending' | 'In Progress' | 'Completed'
    let normalized = newStatus;
    if (typeof newStatus === 'string') {
      const s = newStatus.trim().toLowerCase();
      if (s === 'pending') normalized = 'Pending';
      else if (s === 'in_progress' || s === 'in progress') normalized = 'In Progress';
      else if (s === 'done' || s === 'completed') normalized = 'Completed';
    }

    ai.status = normalized;

    // If linked to a task, keep task status in sync if completed
    if (ai.linked_task_id) {
      const t = this.tasks.find(tsk => tsk.task_id === ai.linked_task_id);
      if (t) {
        if (normalized === 'Completed' && t.status !== 'Completed') {
          t.status = 'Completed';
        } else if (normalized === 'In Progress' && t.status === 'Assigned') {
          t.status = 'In Progress';
        }
      }
    }

    return ai;
  }

  // ============================================================================
  // Member 2 - Phase 3: Faculty Documents Repository
  // ============================================================================

  getFacultyDocuments(facultyId, filters = {}, role = 'faculty') {
    let docs = this.documents.filter(d => d.faculty_id === facultyId);

    if (filters.category && filters.category !== 'ALL') {
      const cat = filters.category.toLowerCase();
      docs = docs.filter(d => (d.category || '').toLowerCase() === cat);
    }

    if (filters.search) {
      const term = filters.search.toLowerCase();
      docs = docs.filter(d => (d.title || '').toLowerCase().includes(term));
    }

    return docs.sort((a, b) => new Date(b.upload_date) - new Date(a.upload_date));
  }

  uploadFacultyDocument(facultyId, payload = {}, file = null, role = 'faculty') {
    const { title, category } = payload;
    if (!title || !category) {
      const err = new Error('Title and category are required.');
      err.status = 400;
      throw err;
    }

    const validCategories = ['Academic', 'Research', 'Administrative', 'Certificates'];
    if (!validCategories.includes(category)) {
      const err = new Error(`Invalid category. Must be one of: [${validCategories.join(', ')}]`);
      err.status = 400;
      throw err;
    }

    const newId = this.documents.length > 0
      ? Math.max(...this.documents.map(d => d.document_id)) + 1
      : 1;

    let filePath = 'uploads/documents/sample_document.pdf';
    let fileSize = 1024 * 500; // 500KB default

    if (file) {
      filePath = file.path ? file.path.replace(/\\/g, '/') : `uploads/documents/${file.filename || file.originalname}`;
      fileSize = file.size || fileSize;
    }

    const doc = {
      document_id: newId,
      faculty_id: facultyId,
      title: title.trim(),
      category: category.trim(),
      file_path: filePath,
      file_size_bytes: fileSize,
      upload_date: new Date().toISOString()
    };

    this.documents.unshift(doc);

    return {
      success: true,
      message: 'Document stored securely in private faculty vault',
      document: doc
    };
  }

  getDocumentForDownload(facultyId, documentId, role = 'faculty') {
    const id = parseInt(documentId, 10);
    const doc = this.documents.find(d => d.document_id === id);
    if (!doc) {
      const err = new Error('Document not found');
      err.status = 404;
      throw err;
    }

    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (!isHodOrAdmin && doc.faculty_id !== facultyId) {
      const err = new Error('Access denied: You do not own this document.');
      err.status = 403;
      throw err;
    }

    return doc;
  }

  deleteFacultyDocument(facultyId, documentId, role = 'faculty') {
    const id = parseInt(documentId, 10);
    const docIndex = this.documents.findIndex(d => d.document_id === id);
    if (docIndex === -1) {
      const err = new Error('Document not found');
      err.status = 404;
      throw err;
    }

    const doc = this.documents[docIndex];
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());
    if (!isHodOrAdmin && doc.faculty_id !== facultyId) {
      const err = new Error('Access denied: You can only delete documents you uploaded.');
      err.status = 403;
      throw err;
    }

    this.documents.splice(docIndex, 1);

    return {
      success: true,
      message: 'Document deleted successfully from private vault',
      deleted_id: id
    };
  }

  // ============================================================================
  // Member 2 - Phase 3: Department Announcements
  // ============================================================================

  getFacultyAnnouncements(facultyId, filters = {}, role = 'faculty') {
    let list = this.announcements.filter(a => 
      !a.target_audience || 
      a.target_audience === 'All' || 
      a.target_audience.toLowerCase() === 'faculty' ||
      a.target_audience.toLowerCase() === 'all'
    );

    if (filters.search) {
      const term = filters.search.toLowerCase();
      list = list.filter(a => 
        (a.title && a.title.toLowerCase().includes(term)) ||
        (a.message && a.message.toLowerCase().includes(term))
      );
    }

    // Sort: pinned notices first, then date descending
    return list.sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      return new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0);
    });
  }
}

// Singleton instance
const facultyMockStore = new FacultyMockStore();

module.exports = facultyMockStore;

