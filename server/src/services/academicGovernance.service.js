/**
 * Academic Governance Service
 * Manages institutional governance operations for SDMCET Information Science & Engineering:
 * 1. BoS (Board of Studies): Official proceedings (Meetings 15-21), resolutions, schemes, syllabi, external/internal panels
 * 2. BoE (Board of Examiners): Question paper scrutiny, Bloom's Taxonomy validation, examiner panels, approvals
 * 3. PBSA (Performance Based Staff Appraisals): Faculty annual appraisals (Category I, II, III), HOD scoring & recommendations
 */

const db = require('../config/db');

// ============================================================================
// 1. OFFICIAL BoS SEED DATA (SDMCET ISE DEPARTMENT - MEETINGS 15 THROUGH 21)
// ============================================================================
const DEFAULT_BOS_MEETINGS = [
  {
    id: 15,
    meeting_no: 15,
    academic_year: '2021-22',
    date: '2021-10-13',
    time: '10:30 AM',
    venue: 'Department Seminar Hall & Virtual Google Meet',
    chairperson: 'Dr. H. S. Jayanna',
    convener: 'Prof. Vijay V. Maladkar',
    status: 'Concluded & Approved',
    document_url: '/uploads/bos/BOS_Meeting_15_2021-22.pdf',
    agenda: [
      'Circulation and review of NEP-2020 UG Structure & Scheme',
      'Approval of 1st and 2nd semester basic engineering courses',
      'Discussion on skill enhancement and ability enhancement courses'
    ],
    members: {
      vtu_nominee: 'Dr. Raghuveer (Professor, NIE Mysore)',
      external_academics: ['Dr. Deepak K. T. (Associate Professor, IIIT Dharwad)'],
      industry_experts: ['Mrs. Shraddha Ghargi (VP, JP Morgan Chase)'],
      internal_faculty: ['Dr. H. S. Jayanna', 'Prof. Vijay V. Maladkar', 'Dr. Rajashekarappa', 'Dr. Leena I. Sakri', 'Prof. Tanweer Ahmed', 'Dr. Deepa Kalasad']
    },
    resolutions: [
      'Approved NEP-2020 1st and 2nd semester foundation structure.',
      'Recommended experiential learning modules for programming fundamentals.',
      'Resolved to introduce Python and Object-Oriented concepts in early semesters.'
    ],
    schemes_affected: ['NEP-2021 UG 1st & 2nd Sem']
  },
  {
    id: 16,
    meeting_no: 16,
    academic_year: '2022-23',
    date: '2022-08-12',
    time: '11:00 AM',
    venue: 'Department Conference Room & Hybrid Mode',
    chairperson: 'Dr. H. S. Jayanna',
    convener: 'Dr. Rajashekarappa',
    status: 'Concluded & Approved',
    document_url: '/uploads/bos/BOS_Meeting_16_2022-23.pdf',
    agenda: [
      'Approval of NEP-2021 3rd and 4th Semester UG Scheme & Syllabus',
      'Approval of M.Tech 1st to 4th Semester curriculum',
      'Inclusion of Linux Kernel concepts and Data Science Laboratory',
      'Formalization of Internshala summer internship credits'
    ],
    members: {
      vtu_nominee: 'Dr. Raghuveer (NIE Mysore)',
      external_academics: ['Dr. Deepak K. T. (IIIT Dharwad)', 'Dr. G. T. Raju (RNSIT Bangalore)'],
      industry_experts: ['Mrs. Shraddha Ghargi (JP Morgan Chase)'],
      internal_faculty: ['Dr. H. S. Jayanna', 'Dr. Rajashekarappa', 'Dr. Leena I. Sakri', 'Prof. Tanweer Ahmed', 'Dr. Varsha S. Jadhav']
    },
    resolutions: [
      'Linux Kernel architecture integrated into Operating Systems course.',
      'Data Science Laboratory approved for 4th semester with Python/R toolkit.',
      'Computer Networks theory slated for 5th semester with integrated socket programming lab.',
      'Internshala certified internships recognized for institutional credit transfer.'
    ],
    schemes_affected: ['NEP-2021 UG 3rd & 4th Sem', 'M.Tech CNE 2022 Scheme']
  },
  {
    id: 17,
    meeting_no: 17,
    academic_year: '2023-24',
    date: '2023-07-08',
    time: '10:00 AM',
    venue: 'Board Room, SDMCET Dharwad',
    chairperson: 'Dr. J. D. Pujari',
    convener: 'Dr. Leena I. Sakri',
    status: 'Concluded & Approved',
    document_url: '/uploads/bos/BOS_Meeting_17_2023-24.pdf',
    agenda: [
      'Approval of NEP-1 (Sem 5 & 6) and NEP-2 (Sem 3 & 4) curricula',
      'Formulation of Mini Project with Social Relevance guidelines',
      'Evaluation benchmarks for Continuous Internal Evaluation (CIE) components'
    ],
    members: {
      vtu_nominee: 'Dr. Pavan Kumar C (IIIT Dharwad)',
      external_academics: ['Dr. Prabhu Prasad B. M. (IIIT Dharwad)'],
      industry_experts: ['Mr. Praveen Patil (Principal Engineer, Cisco Systems)'],
      internal_faculty: ['Dr. J. D. Pujari', 'Dr. Leena I. Sakri', 'Dr. Rajashekarappa', 'Prof. Tanweer Ahmed', 'Dr. Pushpalata']
    },
    resolutions: [
      'Finalized syllabus for 5th & 6th Sem NEP-1 batch including Cloud Computing and Web Tech.',
      'Standardized rubric for Mini Project evaluation (Rubrics R1-R4).',
      'Mandated GitHub repository documentation for all lab CIE submissions.'
    ],
    schemes_affected: ['NEP-1 Sem 5 & 6', 'NEP-2 Sem 3 & 4']
  },
  {
    id: 18,
    meeting_no: 18,
    academic_year: '2023-24',
    date: '2024-05-04',
    time: '11:00 AM',
    venue: 'Department Seminar Hall',
    chairperson: 'Dr. J. D. Pujari',
    convener: 'Dr. Rajashekarappa',
    status: 'Concluded & Approved',
    document_url: '/uploads/bos/BOS_Meeting_18_2023-24.pdf',
    agenda: [
      'Approval of NEP-1 (Sem 7 & 8) & NEP-2 (Sem 5 & 6) scheme & syllabus',
      'Introduction of Generative AI Tools elective',
      'Restructuring Minor Project naming conventions and IDT (Innovation & Design Thinking)'
    ],
    members: {
      vtu_nominee: 'Dr. Pavan Kumar C (IIIT Dharwad)',
      external_academics: ['Prof. P. V. Kulkarni (BEC Bagalkot)'],
      industry_experts: ['Ms. Mahalaxmi Burgi (Engineering Lead, Google India)'],
      internal_faculty: ['Dr. J. D. Pujari', 'Dr. Rajashekarappa', 'Dr. Leena I. Sakri', 'Prof. Tanweer Ahmed', 'Dr. Deepa Kalasad']
    },
    resolutions: [
      'Generative AI and Large Language Models introduced as 7th semester professional elective.',
      'Minor project renamed to Capstone Project Phase-1 with mandatory industry problem statement.',
      'IDT course credits re-balanced with practical prototyping hours.'
    ],
    schemes_affected: ['NEP-1 Sem 7 & 8', 'NEP-2 Sem 5 & 6']
  },
  {
    id: 19,
    meeting_no: 19,
    academic_year: '2024-25',
    date: '2025-03-26',
    time: '10:30 AM',
    venue: 'Department Conference Hall & Google Meet',
    chairperson: 'Dr. J. D. Pujari',
    convener: 'Dr. Rajashekarappa',
    status: 'Concluded & Approved',
    document_url: '/uploads/bos/BOS_Meeting_19_2024-25.pdf',
    agenda: [
      'Approval of 7th & 8th Sem syllabus under NEP-2 scheme',
      'Revision of Cloud Computing syllabus with Kubernetes and Docker containers',
      'Blockchain testbench for Course Technology Assessment (CTA)',
      'Assignment of Edge Computing elective to Dr. S. S. Joshi and Deep Learning to Dr. S. R. Biradar'
    ],
    members: {
      vtu_nominee: 'Dr. Raghuveer (NIE Mysore)',
      external_academics: ['Dr. Pavan Kumar C (IIIT Dharwad)'],
      industry_experts: ['Mrs. Lavanya Patil (Staff Architect, Dell Technologies)', 'Ms. Rohini H (Senior Engineer, Intel)'],
      internal_faculty: ['Dr. J. D. Pujari', 'Dr. Rajashekarappa', 'Dr. S. S. Joshi', 'Dr. S. R. Biradar', 'Prof. Tanweer Ahmed']
    },
    resolutions: [
      'Full revision of Machine Learning Lab with MLOps pipeline experiments.',
      'Cloud Computing updated to include containerization with Docker & Kubernetes orchestration.',
      'Approved Edge Computing 3-credit syllabus authored by Dr. S. S. Joshi.',
      'Approved Deep Learning 4-credit integrated course authored by Dr. S. R. Biradar.'
    ],
    schemes_affected: ['NEP-2 Sem 7 & 8']
  },
  {
    id: 20,
    meeting_no: 20,
    academic_year: '2025-26',
    date: '2025-08-14',
    time: '10:00 AM',
    venue: 'Board Room, SDMCET Dharwad',
    chairperson: 'Dr. J. D. Pujari',
    convener: 'Dr. Rajashekarappa',
    status: 'Concluded & Approved',
    document_url: '/uploads/bos/BOS_Meeting_20_2025-26.pdf',
    agenda: [
      '1st Year Scheme & Syllabus reform for all engineering branches',
      'Introduction of "AI and Its Applications" in 1st Semester for all streams',
      'Revision of Innovation and Design Thinking (IDT) LTP to 1:0:1'
    ],
    members: {
      vtu_nominee: 'Dr. Pavan Kumar C (IIIT Dharwad)',
      external_academics: ['Dr. Prabhu Prasad B. M. (IIIT Dharwad)'],
      industry_experts: ['Mrs. Lavanya Patil (Dell)', 'Mrs. Shraddha Ghargi (JP Morgan)'],
      internal_faculty: ['Dr. J. D. Pujari', 'Dr. Rajashekarappa', 'Dr. Varsha S. Jadhav', 'Prof. Tanweer Ahmed']
    },
    resolutions: [
      'Institutional mandate: AI and Its Applications made a mandatory 3-credit course in 1st semester across all disciplines.',
      'IDT course LTP structure set to 1 lecture, 0 tutorial, 1 practical (hands-on design studio).',
      'Programming in C upgraded with modern coding standards and memory security concepts.'
    ],
    schemes_affected: ['Autonomous 1st Year Universal Scheme 2025']
  },
  {
    id: 21,
    meeting_no: 21,
    academic_year: '2026-27',
    date: '2026-04-25',
    time: '10:30 AM',
    venue: 'Department Seminar Hall & Virtual Conference',
    chairperson: 'Dr. J. D. Pujari',
    convener: 'Dr. Rajashekarappa',
    status: 'Approved & Implemented',
    document_url: '/uploads/bos/BOS_Meeting_21_2026-27_Proceeding_Draft.pdf',
    agenda: [
      'Approval of 1st-8th Semester UG Scheme (NEP-2026 Scheme - Annexure I)',
      'Approval of 3rd-8th Semester Syllabus (NEP-2022 Scheme - Annexure II)',
      'Integration of React.js & Angular in Modern Web Technologies',
      'Unix & Shell Programming (USP) placed in Sem 3, Web Technology in Sem 4',
      'Big Data Analytics (BDA) positioned in Sem 5',
      'Network Security & Cryptography course title and syllabus revamp',
      'Expansion of Inter-Disciplinary Open Electives'
    ],
    members: {
      vtu_nominee: 'Dr. Pavan Kumar C (Associate Professor, IIIT Dharwad)',
      external_academics: [
        'Dr. Prabhu Prasad B. M. (Associate Professor, IIIT Dharwad)',
        'Prof. P. V. Kulkarni (Professor, BEC Bagalkot)'
      ],
      industry_experts: [
        'Ms. Mahalaxmi Burgi (Tech Lead, Google India)',
        'Ms. Rohini H (Senior SoC Engineer, Intel Corporation)'
      ],
      internal_faculty: [
        'Dr. J. D. Pujari (Professor & Head / Chair)',
        'Dr. Rajashekarappa (Professor & Member Secretary)',
        'Dr. Pushpalata (Associate Professor)',
        'Dr. Varsha S. Jadhav (Associate Professor)',
        'Dr. Deepa Kalasad (Associate Professor)',
        'Prof. Tanweer Ahmed (Assistant Professor & Placement Incharge)'
      ]
    },
    resolutions: [
      'Approved 160-credit NEP-2026 Comprehensive UG Scheme spanning 1st to 8th Semester.',
      'Software Engineering syllabus streamlined to core software architecture principles with Agile/Scrum project practice.',
      'Java programming course enriched with contemporary TypeScript, React.js and Angular component frameworks.',
      'USP repositioned into 3rd semester; Web Technology moved into 4th semester to enable early web competency.',
      'Big Data Analytics made core in 5th semester with hands-on PySpark and Apache Kafka data pipelines.',
      'Course title modernized to "Cryptography & Modern Network Security" with Zero-Trust architecture.',
      'Approved 12 new Emerging Open Electives for students of other departments.'
    ],
    schemes_affected: ['NEP-2026 1st-8th Sem UG Scheme', 'NEP-2022 3rd-8th Sem Syllabus']
  }
];

// ============================================================================
// 2. OFFICIAL BoE SEED DATA (QUESTION PAPER SCRUTINY & EXAMINERS PANEL)
// ============================================================================
const DEFAULT_BOE_PANELS = [
  {
    id: 1,
    academic_year: '2025-26',
    semester_type: 'Odd Semester (SEE)',
    chairperson: 'Dr. J. D. Pujari (HOD ISE)',
    external_examiners: [
      { name: 'Dr. Ramesh K.', college: 'KLE Technological University, Hubballi', designation: 'Professor' },
      { name: 'Dr. S. B. Kulkarni', college: 'B.V.B. College of Engg, Hubballi', designation: 'Associate Professor' }
    ],
    internal_examiners: ['Dr. Rajashekarappa', 'Dr. Leena I. Sakri', 'Prof. Tanweer Ahmed', 'Dr. Deepa Kalasad'],
    status: 'Active Panel'
  },
  {
    id: 2,
    academic_year: '2025-26',
    semester_type: 'Even Semester (SEE)',
    chairperson: 'Dr. J. D. Pujari (HOD ISE)',
    external_examiners: [
      { name: 'Dr. Pavan Kumar C.', college: 'IIIT Dharwad', designation: 'Associate Professor' },
      { name: 'Dr. Anita Patil', college: 'GIT Belagavi', designation: 'Professor' }
    ],
    internal_examiners: ['Dr. Varsha S. Jadhav', 'Dr. Pushpalata', 'Dr. S. S. Joshi', 'Dr. S. R. Biradar'],
    status: 'Constituted'
  }
];

const DEFAULT_BOE_SCRUTINIES = [
  {
    id: 1,
    subject_code: '21IS302',
    subject_name: 'Data Structures and Applications',
    semester: 3,
    exam_cycle: 'SEE 2025-26 Odd',
    qp_setter: 'Prof. Anitha B. (External - BEC Bagalkot)',
    scrutinizer: 'Dr. Rajashekarappa (SDMCET ISE)',
    scrutiny_date: '2025-12-10',
    syllabus_coverage_pct: 100,
    blooms_distribution: {
      l1_l2_recall_understand: 30,
      l3_l4_apply_analyze: 55,
      l5_l6_evaluate_create: 15
    },
    criteria_checks: {
      all_modules_represented: true,
      marks_distribution_correct: true,
      scheme_of_valuation_attached: true,
      no_typographical_errors: true,
      diagrams_clear: true
    },
    verdict: 'Approved',
    scrutinizer_remarks: 'Comprehensive coverage across all 5 modules. Algorithm complexity analysis well-tested in Module 3. Scheme of valuation clear with step marks.',
    signature_hash: 'SDM-BOE-2025-DS-APPROVED-9842'
  },
  {
    id: 2,
    subject_code: '21IS403',
    subject_name: 'Operating Systems & Linux Architecture',
    semester: 4,
    exam_cycle: 'SEE 2025-26 Even',
    qp_setter: 'Prof. Tanweer Ahmed (Internal)',
    scrutinizer: 'Dr. Ramesh K. (External - KLE Tech)',
    scrutiny_date: '2026-05-15',
    syllabus_coverage_pct: 100,
    blooms_distribution: {
      l1_l2_recall_understand: 25,
      l3_l4_apply_analyze: 60,
      l5_l6_evaluate_create: 15
    },
    criteria_checks: {
      all_modules_represented: true,
      marks_distribution_correct: true,
      scheme_of_valuation_attached: true,
      no_typographical_errors: true,
      diagrams_clear: true
    },
    verdict: 'Approved',
    scrutinizer_remarks: 'Excellent practical deadlock avoidance and paging numericals. Complies 100% with BoS Meeting 16 guidelines.',
    signature_hash: 'SDM-BOE-2026-OS-APPROVED-7714'
  },
  {
    id: 3,
    subject_code: '21IS501',
    subject_name: 'Computer Networks & Security',
    semester: 5,
    exam_cycle: 'SEE 2025-26 Odd',
    qp_setter: 'Dr. Leena I. Sakri (Internal)',
    scrutinizer: 'Dr. Pavan Kumar C. (IIIT Dharwad)',
    scrutiny_date: '2025-12-12',
    syllabus_coverage_pct: 95,
    blooms_distribution: {
      l1_l2_recall_understand: 35,
      l3_l4_apply_analyze: 50,
      l5_l6_evaluate_create: 15
    },
    criteria_checks: {
      all_modules_represented: true,
      marks_distribution_correct: true,
      scheme_of_valuation_attached: true,
      no_typographical_errors: false,
      diagrams_clear: true
    },
    verdict: 'Minor Corrections Required',
    scrutinizer_remarks: 'Question 4(b) subnet mask typo corrected from 255.255.0.0 to 255.255.255.192. Scheme updated accordingly.',
    signature_hash: 'SDM-BOE-2025-CN-CORRECTED-3109'
  },
  {
    id: 4,
    subject_code: '21IS602',
    subject_name: 'Machine Learning & Neural Networks',
    semester: 6,
    exam_cycle: 'SEE 2025-26 Even',
    qp_setter: 'Dr. S. R. Biradar (Internal)',
    scrutinizer: 'Dr. Anita Patil (GIT Belagavi)',
    scrutiny_date: '2026-05-18',
    syllabus_coverage_pct: 100,
    blooms_distribution: {
      l1_l2_recall_understand: 20,
      l3_l4_apply_analyze: 60,
      l5_l6_evaluate_create: 20
    },
    criteria_checks: {
      all_modules_represented: true,
      marks_distribution_correct: true,
      scheme_of_valuation_attached: true,
      no_typographical_errors: true,
      diagrams_clear: true
    },
    verdict: 'Approved',
    scrutinizer_remarks: 'High standard questions covering gradient descent derivations and backpropagation matrix calculations.',
    signature_hash: 'SDM-BOE-2026-ML-APPROVED-5521'
  },
  {
    id: 5,
    subject_code: '21IS701',
    subject_name: 'Cloud Computing & DevOps',
    semester: 7,
    exam_cycle: 'SEE 2025-26 Odd',
    qp_setter: 'Prof. K. G. Patil (External - BEC Bagalkot)',
    scrutinizer: 'Dr. Deepa Kalasad (SDMCET ISE)',
    scrutiny_date: '2025-12-14',
    syllabus_coverage_pct: 100,
    blooms_distribution: {
      l1_l2_recall_understand: 25,
      l3_l4_apply_analyze: 55,
      l5_l6_evaluate_create: 20
    },
    criteria_checks: {
      all_modules_represented: true,
      marks_distribution_correct: true,
      scheme_of_valuation_attached: true,
      no_typographical_errors: true,
      diagrams_clear: true
    },
    verdict: 'Approved',
    scrutinizer_remarks: 'Includes Docker compose scenarios and Kubernetes ingress controllers per BoS Meeting 19 directives.',
    signature_hash: 'SDM-BOE-2025-CC-APPROVED-8190'
  }
];

// ============================================================================
// 3. OFFICIAL PBSA SEED DATA (PERFORMANCE BASED STAFF APPRAISALS - AICTE/PBAS)
// ============================================================================
const DEFAULT_PBSA_APPRAISALS = [
  {
    id: 1,
    faculty_id: 'ISDT16',
    faculty_name: 'Prof. Tanweer Ahmed',
    designation: 'Assistant Professor & Placement Incharge',
    department: 'Information Science & Engineering',
    academic_year: '2025-26',
    qualification: 'M.Tech, (Ph.D.)',
    experience_years: 14,
    status: 'Reviewed & Scored',
    submission_date: '2026-05-10',
    review_date: '2026-05-20',

    // Category 1: Teaching, Learning & Evaluation Activities (Max 100)
    category_1: {
      lectures_contact_hours: 48, // max 50
      innovative_teaching_methods: 19, // max 20 (Smart board, Kaggle datasets, GitHub classroom)
      exam_duties: 19, // max 20 (BoE QP setter, CIE valuation, Invigilation)
      student_feedback_index: 9.6, // max 10 (96% student satisfaction)
      self_score: 95.6,
      hod_score: 95.0,
      remarks: 'Consistently exceptional student rapport, high engagement in Operating Systems & System Programming.'
    },

    // Category 2: Research, Publications & Intellectual Output (Max 100)
    category_2: {
      journal_publications: 32, // max 40 (Scopus / IEEE Access)
      conferences_patents: 20, // max 25 (IEEE International Conference Dharwad)
      sponsored_projects_consultancy: 15, // max 20 (Industry cloud migration grant)
      guidance_and_fdp: 14, // max 15 (ATAL FDP on Cloud Security completed)
      self_score: 81.0,
      hod_score: 80.0,
      remarks: 'Productive research momentum in distributed system security; 2 Scopus indexed articles.'
    },

    // Category 3: Institutional & Departmental Responsibilities (Max 50)
    category_3: {
      dept_responsibilities: 30, // max 30 (Head of Training & Placement, Dept Mentorship Lead, Lab Incharge)
      college_committees: 18, // max 20 (College Placement Advisory Committee, NAAC Criterion 5 Member)
      self_score: 48.0,
      hod_score: 48.0,
      remarks: 'Outstanding dedication as Placement Incharge; coordinated 532+ offers and top packages up to ₹32.02 LPA.'
    },

    total_self_score: 224.6, // out of 250 (89.84%)
    total_hod_score: 223.0, // out of 250 (89.20%)
    performance_grade: 'Outstanding',
    hod_evaluation: 'Prof. Tanweer Ahmed has rendered exemplary service to both academic pedagogy and student career advancement as Placement Incharge. His proactive leadership brought marquee tech employers to campus.',
    hod_recommendations: [
      'Recommended for Annual Performance Increment',
      'Strongly recommended for Career Advancement Scheme (CAS) promotion to Associate Professor',
      'Confer Departmental Commendation for Placement Excellence'
    ],
    research_papers: [
      {
        id: 101,
        title: 'Decentralized Multi-Cloud Workload Scheduling with Zero-Trust Security Protocols',
        authors: 'Tanweer Ahmed, Rajashekarappa, et al.',
        journal_conference_name: 'IEEE Access (Vol. 13, Issue 2)',
        indexing: 'Scopus / IEEE Xplore',
        year: 2025,
        issn_isbn: '2169-3536',
        doi_url: 'https://doi.org/10.1109/ACCESS.2025.334190',
        document_url: '/uploads/pbsa/paper_tanweer_ahmed_cloud_security_2025.pdf',
        pdf_name: 'IEEE_Access_MultiCloud_TanweerAhmed.pdf',
        points_claimed: 16.0,
        status: 'Verified by HOD'
      },
      {
        id: 102,
        title: 'Adaptive Rate Pacing and Congestion Avoidance in Software-Defined Autonomous Networks',
        authors: 'Tanweer Ahmed, K. Ramesh',
        journal_conference_name: 'Elsevier Computer Networks Journal',
        indexing: 'SCI / Scopus Indexed',
        year: 2024,
        issn_isbn: '1389-1286',
        doi_url: 'https://doi.org/10.1016/j.comnet.2024.110291',
        points_claimed: 16.0,
        status: 'Verified by HOD'
      }
    ],
    supporting_documents: [
      {
        id: 201,
        category: 'Institutional Appointment Order',
        title: 'SDMCET Institutional Training & Placement Incharge Order',
        description: 'Office order appointing Prof. Tanweer Ahmed as Department Head of Training and Placements.',
        file_url: '/uploads/documents/placement_incharge_order.pdf',
        uploaded_at: '2025-08-01'
      },
      {
        id: 202,
        category: 'Faculty Development Program',
        title: 'AICTE ATAL FDP Certificate on Cloud Security & DevSecOps',
        description: '2-week advanced training program completed with distinction.',
        file_url: '/uploads/documents/atal_fdp_cloud_security.pdf',
        uploaded_at: '2025-11-15'
      }
    ]
  },
  {
    id: 2,
    faculty_id: 'ISDT34',
    faculty_name: 'Dr. Rajashekarappa',
    designation: 'Professor',
    department: 'Information Science & Engineering',
    academic_year: '2025-26',
    qualification: 'Ph.D., M.Tech',
    experience_years: 22,
    status: 'Reviewed & Scored',
    submission_date: '2026-05-12',
    review_date: '2026-05-21',

    category_1: {
      lectures_contact_hours: 47,
      innovative_teaching_methods: 18,
      exam_duties: 20,
      student_feedback_index: 9.4,
      self_score: 94.4,
      hod_score: 94.0,
      remarks: 'High pedagogical rigor in Data Structures & Advanced Algorithms.'
    },
    category_2: {
      journal_publications: 38,
      conferences_patents: 24,
      sponsored_projects_consultancy: 18,
      guidance_and_fdp: 15,
      self_score: 95.0,
      hod_score: 94.5,
      remarks: 'Guiding 4 Ph.D. scholars under VTU; 4 Q1/Q2 journal publications.'
    },
    category_3: {
      dept_responsibilities: 29,
      college_committees: 19,
      self_score: 48.0,
      hod_score: 48.0,
      remarks: 'BoS Member Secretary, Academic Council Member, NIRF Committee Member.'
    },

    total_self_score: 237.4,
    total_hod_score: 236.5,
    performance_grade: 'Outstanding',
    hod_evaluation: 'Outstanding academic leadership, stellar research output, and meticulous execution as Member Secretary of the Board of Studies.',
    hod_recommendations: [
      'Recommended for Annual Increment',
      'Nominated for Institutional Best Researcher Award'
    ]
  },
  {
    id: 4,
    faculty_id: 'ISDT28',
    faculty_name: 'Dr. Deepa M Kalasad',
    designation: 'Associate Professor',
    department: 'Information Science & Engineering',
    academic_year: '2025-26',
    qualification: 'Ph.D., M.Tech',
    experience_years: 15,
    status: 'Submitted to HOD',
    submission_date: '2026-05-18',
    review_date: null,

    category_1: {
      lectures_contact_hours: 47,
      innovative_teaching_methods: 17,
      exam_duties: 18,
      student_feedback_index: 9.0,
      self_score: 91.0,
      hod_score: null,
      remarks: 'Specialized focus in Database Management and Big Data Analytics.'
    },
    category_2: {
      journal_publications: 28,
      conferences_patents: 18,
      sponsored_projects_consultancy: 12,
      guidance_and_fdp: 12,
      self_score: 70.0,
      hod_score: null,
      remarks: 'Submitted patent on distributed indexing mechanisms.'
    },
    category_3: {
      dept_responsibilities: 26,
      college_committees: 16,
      self_score: 42.0,
      hod_score: null,
      remarks: 'Department Timetable Coordinator, Mentor to 22 students.'
    },

    total_self_score: 203.0,
    total_hod_score: null,
    performance_grade: 'Pending Verification',
    hod_evaluation: null,
    hod_recommendations: []
  },
  {
    id: 5,
    faculty_id: 'ISDT24',
    faculty_name: 'Dr. Varsha Jadhav',
    designation: 'Associate Professor',
    department: 'Information Science & Engineering',
    academic_year: '2025-26',
    qualification: 'Ph.D., M.Tech',
    experience_years: 16,
    status: 'Reviewed & Scored',
    submission_date: '2026-05-15',
    review_date: '2026-05-22',

    category_1: {
      lectures_contact_hours: 48,
      innovative_teaching_methods: 18,
      exam_duties: 19,
      student_feedback_index: 9.5,
      self_score: 94.5,
      hod_score: 94.0,
      remarks: 'Exemplary teaching delivery in Operating Systems, Unix Shell Programming, and Machine Learning.'
    },
    category_2: {
      journal_publications: 34,
      conferences_patents: 22,
      sponsored_projects_consultancy: 16,
      guidance_and_fdp: 14,
      self_score: 86.0,
      hod_score: 85.0,
      remarks: 'Strong research trajectory in Computer Vision & Image Processing; 3 Scopus indexed journal articles.'
    },
    category_3: {
      dept_responsibilities: 28,
      college_committees: 18,
      self_score: 46.0,
      hod_score: 46.0,
      remarks: 'BoS Internal Member, NBA Criteria Coordinator, Lab Incharge for Advanced Computing Lab.'
    },

    total_self_score: 226.5,
    total_hod_score: 225.0,
    performance_grade: 'Outstanding',
    hod_evaluation: 'Dr. Varsha Jadhav has exhibited commendable academic rigor in classroom delivery, strong research contributions in Computer Vision, and diligent execution of departmental BoS and accreditation portfolios.',
    hod_recommendations: [
      'Recommended for Annual Performance Increment',
      'Commended for Research & Curriculum Contribution'
    ],
    research_papers: [
      {
        id: 301,
        title: 'Deep Convolutional Neural Networks for Automated Segmentation of Brain Lesions in Multi-Modal MRI',
        authors: 'Dr. Varsha Jadhav, S. V. Vaidya, et al.',
        journal_conference_name: 'IEEE Transactions on Medical Imaging (Vol. 44, No. 3)',
        indexing: 'SCI & Scopus Q1 Indexed',
        year: 2025,
        issn_isbn: '0278-0062',
        doi_url: 'https://doi.org/10.1109/TMI.2025.108291',
        document_url: '/uploads/pbsa/paper_varsha_jadhav_brain_mri_2025.pdf',
        pdf_name: 'IEEE_TMI_Brain_MRI_VarshaJadhav.pdf',
        points_claimed: 18.0,
        status: 'Verified by HOD'
      },
      {
        id: 302,
        title: 'Edge-Optimized Vision Transformers for Real-Time Agricultural Crop Disease Detection',
        authors: 'Dr. Varsha Jadhav, J. D. Pujari',
        journal_conference_name: 'Springer Journal of Real-Time Image Processing',
        indexing: 'Scopus Indexed (Impact Factor 3.2)',
        year: 2024,
        issn_isbn: '1861-8200',
        doi_url: 'https://doi.org/10.1007/s11554-024-01429-x',
        points_claimed: 16.0,
        status: 'Verified by HOD'
      },
      {
        id: 303,
        title: 'Contrastive Self-Supervised Learning for Low-Light Vision Analysis',
        authors: 'Dr. Varsha Jadhav, Deepa Kalasad',
        journal_conference_name: 'IEEE International Conference on Computer Vision & Pattern Recognition (CVPR)',
        indexing: 'IEEE Conference / Scopus',
        year: 2025,
        issn_isbn: '979-8-3503-4921-8',
        doi_url: 'https://doi.org/10.1109/CVPR58921.2025.00842',
        points_claimed: 12.0,
        status: 'Verified by HOD'
      }
    ],
    supporting_documents: [
      {
        id: 401,
        category: 'Department Accreditation Portfolio',
        title: 'NBA Criteria 2 & 5 Coordinator Official Assignment Letter',
        description: 'Letter of appointment for NBA Self-Assessment Report preparation for ISE Department.',
        file_url: '/uploads/documents/nba_criteria_coordinator.pdf',
        uploaded_at: '2025-07-15'
      },
      {
        id: 402,
        category: 'Faculty Development Program',
        title: 'AICTE ATAL 2-Week Advanced FDP on Generative AI & Deep Learning',
        description: 'National level certification on Transformer architectures and multimodal models.',
        file_url: '/uploads/documents/atal_genai_certificate.pdf',
        uploaded_at: '2025-12-05'
      },
      {
        id: 403,
        category: 'BoS Internal Member Notification',
        title: 'Board of Studies (BoS) Internal Member Notification (Meeting 20 & 21)',
        description: 'Nomination for curriculum design in Operating Systems & Vision systems.',
        file_url: '/uploads/documents/bos_member_nomination.pdf',
        uploaded_at: '2026-03-20'
      }
    ]
  }
];

// In-memory live store for reactive operations
let liveStore = {
  bosMeetings: JSON.parse(JSON.stringify(DEFAULT_BOS_MEETINGS)),
  boePanels: JSON.parse(JSON.stringify(DEFAULT_BOE_PANELS)),
  boeScrutinies: JSON.parse(JSON.stringify(DEFAULT_BOE_SCRUTINIES)),
  pbsaAppraisals: JSON.parse(JSON.stringify(DEFAULT_PBSA_APPRAISALS)),
  lastUpdated: new Date().toISOString()
};

// ============================================================================
// DATABASE TABLE INITIALIZATION
// ============================================================================
async function initTablesIfDbReady() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS bos_meetings (
        id SERIAL PRIMARY KEY,
        meeting_no INT UNIQUE NOT NULL,
        academic_year VARCHAR(20) NOT NULL,
        date DATE NOT NULL,
        time VARCHAR(20),
        venue VARCHAR(255),
        chairperson VARCHAR(100),
        convener VARCHAR(100),
        status VARCHAR(50) DEFAULT 'Concluded & Approved',
        document_url TEXT,
        agenda JSONB,
        members JSONB,
        resolutions JSONB,
        schemes_affected JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS boe_scrutinies (
        id SERIAL PRIMARY KEY,
        subject_code VARCHAR(50) NOT NULL,
        subject_name VARCHAR(255) NOT NULL,
        semester INT NOT NULL,
        exam_cycle VARCHAR(100) NOT NULL,
        qp_setter VARCHAR(255) NOT NULL,
        scrutinizer VARCHAR(255) NOT NULL,
        scrutiny_date DATE NOT NULL,
        syllabus_coverage_pct INT DEFAULT 100,
        blooms_distribution JSONB,
        criteria_checks JSONB,
        verdict VARCHAR(50) DEFAULT 'Approved',
        scrutinizer_remarks TEXT,
        signature_hash VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS pbsa_appraisals (
        id SERIAL PRIMARY KEY,
        faculty_id VARCHAR(50) NOT NULL,
        faculty_name VARCHAR(150) NOT NULL,
        designation VARCHAR(100) NOT NULL,
        department VARCHAR(100) DEFAULT 'Information Science & Engineering',
        academic_year VARCHAR(20) NOT NULL,
        qualification VARCHAR(100),
        experience_years INT,
        status VARCHAR(50) DEFAULT 'Draft',
        category_1 JSONB,
        category_2 JSONB,
        category_3 JSONB,
        total_self_score NUMERIC(5,2),
        total_hod_score NUMERIC(5,2),
        performance_grade VARCHAR(50),
        hod_evaluation TEXT,
        hod_recommendations JSONB,
        submission_date DATE,
        review_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch (err) {
    // Database might be offline; liveStore handles all queries gracefully
  }
}

initTablesIfDbReady();

// ============================================================================
// SERVICE API IMPLEMENTATIONS
// ============================================================================

const AcademicGovernanceService = {
  // --------------------------------------------------------------------------
  // BoS (Board of Studies)
  // --------------------------------------------------------------------------
  getBosMeetings: async function () {
    try {
      const res = await db.query('SELECT * FROM bos_meetings ORDER BY meeting_no DESC');
      if (res && res.rows && res.rows.length > 0) {
        return res.rows;
      }
    } catch (e) {
      // Fallback to in-memory store
    }
    return liveStore.bosMeetings.sort((a, b) => b.meeting_no - a.meeting_no);
  },

  getBosMeetingById: async function (id) {
    const meetingId = parseInt(id, 10);
    try {
      const res = await db.query('SELECT * FROM bos_meetings WHERE id = $1', [meetingId]);
      if (res && res.rows && res.rows.length > 0) return res.rows[0];
    } catch (e) {}
    return liveStore.bosMeetings.find(m => m.id === meetingId) || null;
  },

  createBosMeeting: async function (data) {
    const newMeeting = {
      id: liveStore.bosMeetings.length > 0 ? Math.max(...liveStore.bosMeetings.map(m => m.id)) + 1 : 1,
      meeting_no: parseInt(data.meeting_no, 10) || (liveStore.bosMeetings.length + 15),
      academic_year: data.academic_year || '2026-27',
      date: data.date || new Date().toISOString().split('T')[0],
      time: data.time || '10:30 AM',
      venue: data.venue || 'Department Seminar Hall, SDMCET',
      chairperson: data.chairperson || 'Dr. J. D. Pujari',
      convener: data.convener || 'Dr. Rajashekarappa',
      status: data.status || 'Scheduled',
      document_url: data.document_url || null,
      agenda: Array.isArray(data.agenda) ? data.agenda : [data.agenda || 'Curriculum revision'],
      members: data.members || {
        vtu_nominee: 'Dr. Pavan Kumar C (IIIT Dharwad)',
        external_academics: ['Dr. Prabhu Prasad B. M. (IIIT Dharwad)'],
        industry_experts: ['Ms. Mahalaxmi Burgi (Google)'],
        internal_faculty: ['Dr. J. D. Pujari', 'Dr. Rajashekarappa', 'Prof. Tanweer Ahmed']
      },
      resolutions: Array.isArray(data.resolutions) ? data.resolutions : [],
      schemes_affected: Array.isArray(data.schemes_affected) ? data.schemes_affected : ['NEP-2026 UG Scheme']
    };

    liveStore.bosMeetings.unshift(newMeeting);
    liveStore.lastUpdated = new Date().toISOString();

    try {
      await db.query(
        `INSERT INTO bos_meetings (meeting_no, academic_year, date, time, venue, chairperson, convener, status, document_url, agenda, members, resolutions, schemes_affected)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          newMeeting.meeting_no, newMeeting.academic_year, newMeeting.date, newMeeting.time,
          newMeeting.venue, newMeeting.chairperson, newMeeting.convener, newMeeting.status,
          newMeeting.document_url, JSON.stringify(newMeeting.agenda), JSON.stringify(newMeeting.members),
          JSON.stringify(newMeeting.resolutions), JSON.stringify(newMeeting.schemes_affected)
        ]
      );
    } catch (e) {}

    return newMeeting;
  },

  updateBosMeeting: async function (id, data) {
    const meetingId = parseInt(id, 10);
    const idx = liveStore.bosMeetings.findIndex(m => m.id === meetingId);
    if (idx === -1) return null;

    liveStore.bosMeetings[idx] = { ...liveStore.bosMeetings[idx], ...data, id: meetingId };
    liveStore.lastUpdated = new Date().toISOString();

    try {
      await db.query(
        `UPDATE bos_meetings SET
          meeting_no = COALESCE($1, meeting_no),
          academic_year = COALESCE($2, academic_year),
          date = COALESCE($3, date),
          time = COALESCE($4, time),
          venue = COALESCE($5, venue),
          chairperson = COALESCE($6, chairperson),
          convener = COALESCE($7, convener),
          status = COALESCE($8, status),
          document_url = COALESCE($9, document_url),
          agenda = COALESCE($10, agenda),
          members = COALESCE($11, members),
          resolutions = COALESCE($12, resolutions),
          schemes_affected = COALESCE($13, schemes_affected),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $14`,
        [
          data.meeting_no, data.academic_year, data.date, data.time, data.venue,
          data.chairperson, data.convener, data.status, data.document_url,
          data.agenda ? JSON.stringify(data.agenda) : null,
          data.members ? JSON.stringify(data.members) : null,
          data.resolutions ? JSON.stringify(data.resolutions) : null,
          data.schemes_affected ? JSON.stringify(data.schemes_affected) : null,
          meetingId
        ]
      );
    } catch (e) {}

    return liveStore.bosMeetings[idx];
  },

  // --------------------------------------------------------------------------
  // BoE (Board of Examiners)
  // --------------------------------------------------------------------------
  getBoePanels: async function () {
    return liveStore.boePanels;
  },

  getBoeScrutinies: async function () {
    try {
      const res = await db.query('SELECT * FROM boe_scrutinies ORDER BY id DESC');
      if (res && res.rows && res.rows.length > 0) return res.rows;
    } catch (e) {}
    return liveStore.boeScrutinies;
  },

  createBoeScrutiny: async function (data) {
    const newScrutiny = {
      id: liveStore.boeScrutinies.length > 0 ? Math.max(...liveStore.boeScrutinies.map(s => s.id)) + 1 : 1,
      subject_code: data.subject_code || '21IS601',
      subject_name: data.subject_name || 'Software Engineering & Agile Methodologies',
      semester: parseInt(data.semester, 10) || 6,
      exam_cycle: data.exam_cycle || 'SEE 2025-26 Even',
      qp_setter: data.qp_setter || 'Prof. Tanweer Ahmed',
      scrutinizer: data.scrutinizer || 'Dr. Rajashekarappa',
      scrutiny_date: data.scrutiny_date || new Date().toISOString().split('T')[0],
      syllabus_coverage_pct: parseInt(data.syllabus_coverage_pct, 10) || 100,
      blooms_distribution: data.blooms_distribution || {
        l1_l2_recall_understand: 30,
        l3_l4_apply_analyze: 50,
        l5_l6_evaluate_create: 20
      },
      criteria_checks: data.criteria_checks || {
        all_modules_represented: true,
        marks_distribution_correct: true,
        scheme_of_valuation_attached: true,
        no_typographical_errors: true,
        diagrams_clear: true
      },
      verdict: data.verdict || 'Approved',
      scrutinizer_remarks: data.scrutinizer_remarks || 'Verified question paper and scheme of valuation.',
      signature_hash: `SDM-BOE-${Date.now().toString(36).toUpperCase()}`
    };

    liveStore.boeScrutinies.unshift(newScrutiny);
    liveStore.lastUpdated = new Date().toISOString();

    try {
      await db.query(
        `INSERT INTO boe_scrutinies (subject_code, subject_name, semester, exam_cycle, qp_setter, scrutinizer, scrutiny_date, syllabus_coverage_pct, blooms_distribution, criteria_checks, verdict, scrutinizer_remarks, signature_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          newScrutiny.subject_code, newScrutiny.subject_name, newScrutiny.semester,
          newScrutiny.exam_cycle, newScrutiny.qp_setter, newScrutiny.scrutinizer,
          newScrutiny.scrutiny_date, newScrutiny.syllabus_coverage_pct,
          JSON.stringify(newScrutiny.blooms_distribution), JSON.stringify(newScrutiny.criteria_checks),
          newScrutiny.verdict, newScrutiny.scrutinizer_remarks, newScrutiny.signature_hash
        ]
      );
    } catch (e) {}

    return newScrutiny;
  },

  updateBoeScrutiny: async function (id, data) {
    const scrutinyId = parseInt(id, 10);
    const idx = liveStore.boeScrutinies.findIndex(s => s.id === scrutinyId);
    if (idx === -1) return null;

    liveStore.boeScrutinies[idx] = { ...liveStore.boeScrutinies[idx], ...data, id: scrutinyId };
    liveStore.lastUpdated = new Date().toISOString();

    try {
      await db.query(
        `UPDATE boe_scrutinies SET
          verdict = COALESCE($1, verdict),
          scrutinizer_remarks = COALESCE($2, scrutinizer_remarks),
          syllabus_coverage_pct = COALESCE($3, syllabus_coverage_pct),
          blooms_distribution = COALESCE($4, blooms_distribution),
          criteria_checks = COALESCE($5, criteria_checks)
        WHERE id = $6`,
        [
          data.verdict, data.scrutinizer_remarks, data.syllabus_coverage_pct,
          data.blooms_distribution ? JSON.stringify(data.blooms_distribution) : null,
          data.criteria_checks ? JSON.stringify(data.criteria_checks) : null,
          scrutinyId
        ]
      );
    } catch (e) {}

    return liveStore.boeScrutinies[idx];
  },

  // --------------------------------------------------------------------------
  // PBSA (Performance Based Staff Appraisals - AICTE / PBAS)
  // --------------------------------------------------------------------------
  getPbsaAppraisals: async function (facultyId = null) {
    let appraisals = liveStore.pbsaAppraisals;
    try {
      const fRes = await db.query("SELECT faculty_id, name, designation FROM faculty WHERE status = 'Active'");
      if (fRes && fRes.rows && fRes.rows.length > 0) {
        const facultyMap = new Map(fRes.rows.map(f => [f.faculty_id, f]));
        appraisals = appraisals
          .filter(a => facultyMap.has(a.faculty_id))
          .map(a => {
            const f = facultyMap.get(a.faculty_id);
            return {
              ...a,
              faculty_id: f.faculty_id,
              designation: f.designation || a.designation
            };
          });
      }
    } catch (e) {}

    if (facultyId) {
      const q = String(facultyId).trim().toLowerCase();
      appraisals = appraisals.filter(a => {
        const fid = (a.faculty_id || '').toLowerCase();
        const fname = (a.faculty_name || '').toLowerCase();
        return fid === q ||
               fname.includes(q) ||
               (q.includes('varsha') && fname.includes('varsha')) ||
               (q.includes('tanweer') && fname.includes('tanweer')) ||
               (q.includes('rajashekar') && fname.includes('rajashekar')) ||
               (q.includes('deepa') && fname.includes('deepa'));
      });
    }
    try {
      const scholarSyncService = require('./scholarSync.service');
      for (const a of appraisals) {
        await scholarSyncService.getFacultyPublications(a.faculty_id);
      }
    } catch (_) {}
    return appraisals;
  },

  getPbsaById: async function (id) {
    const appraisalId = parseInt(id, 10);
    return liveStore.pbsaAppraisals.find(a => a.id === appraisalId) || null;
  },

  createPbsa: async function (data) {
    // Calculate total self score
    const c1 = data.category_1 || {};
    const c2 = data.category_2 || {};
    const c3 = data.category_3 || {};

    const cat1Score = (parseFloat(c1.lectures_contact_hours) || 0) +
                      (parseFloat(c1.innovative_teaching_methods) || 0) +
                      (parseFloat(c1.exam_duties) || 0) +
                      (parseFloat(c1.student_feedback_index) || 0);

    const cat2Score = (parseFloat(c2.journal_publications) || 0) +
                      (parseFloat(c2.conferences_patents) || 0) +
                      (parseFloat(c2.sponsored_projects_consultancy) || 0) +
                      (parseFloat(c2.guidance_and_fdp) || 0);

    const cat3Score = (parseFloat(c3.dept_responsibilities) || 0) +
                      (parseFloat(c3.college_committees) || 0);

    const totalSelf = parseFloat((cat1Score + cat2Score + cat3Score).toFixed(2));

    const newAppraisal = {
      id: liveStore.pbsaAppraisals.length > 0 ? Math.max(...liveStore.pbsaAppraisals.map(a => a.id)) + 1 : 1,
      faculty_id: data.faculty_id || 'ISDT16',
      faculty_name: data.faculty_name || 'Prof. Tanweer Ahmed',
      designation: data.designation || 'Assistant Professor & Placement Incharge',
      department: data.department || 'Information Science & Engineering',
      academic_year: data.academic_year || '2025-26',
      qualification: data.qualification || 'M.Tech',
      experience_years: parseInt(data.experience_years, 10) || 14,
      status: data.status || 'Submitted to HOD',
      submission_date: new Date().toISOString().split('T')[0],
      review_date: null,
      category_1: { ...c1, self_score: cat1Score, hod_score: null },
      category_2: { ...c2, self_score: cat2Score, hod_score: null },
      category_3: { ...c3, self_score: cat3Score, hod_score: null },
      total_self_score: totalSelf,
      total_hod_score: null,
      performance_grade: 'Pending HOD Verification',
      hod_evaluation: null,
      hod_recommendations: []
    };

    liveStore.pbsaAppraisals.unshift(newAppraisal);
    liveStore.lastUpdated = new Date().toISOString();

    try {
      await db.query(
        `INSERT INTO pbsa_appraisals (faculty_id, faculty_name, designation, department, academic_year, qualification, experience_years, status, category_1, category_2, category_3, total_self_score, total_hod_score, performance_grade, submission_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          newAppraisal.faculty_id, newAppraisal.faculty_name, newAppraisal.designation,
          newAppraisal.department, newAppraisal.academic_year, newAppraisal.qualification,
          newAppraisal.experience_years, newAppraisal.status, JSON.stringify(newAppraisal.category_1),
          JSON.stringify(newAppraisal.category_2), JSON.stringify(newAppraisal.category_3),
          newAppraisal.total_self_score, null, newAppraisal.performance_grade, newAppraisal.submission_date
        ]
      );
    } catch (e) {}

    return newAppraisal;
  },

  reviewPbsaByHod: async function (id, reviewData) {
    const appraisalId = parseInt(id, 10);
    const idx = liveStore.pbsaAppraisals.findIndex(a => a.id === appraisalId);
    if (idx === -1) return null;

    const current = liveStore.pbsaAppraisals[idx];
    const cat1Hod = parseFloat(reviewData.cat1_hod_score) || current.category_1.self_score;
    const cat2Hod = parseFloat(reviewData.cat2_hod_score) || current.category_2.self_score;
    const cat3Hod = parseFloat(reviewData.cat3_hod_score) || current.category_3.self_score;
    const totalHod = parseFloat((cat1Hod + cat2Hod + cat3Hod).toFixed(2));

    let grade = 'Satisfactory';
    const pct = (totalHod / 250) * 100;
    if (pct >= 90) grade = 'Outstanding';
    else if (pct >= 80) grade = 'Very Good';
    else if (pct >= 70) grade = 'Good';
    else if (pct < 60) grade = 'Needs Improvement';

    const updated = {
      ...current,
      status: 'Reviewed',
      review_date: new Date().toISOString().split('T')[0],
      category_1: { ...current.category_1, hod_score: cat1Hod },
      category_2: { ...current.category_2, hod_score: cat2Hod },
      category_3: { ...current.category_3, hod_score: cat3Hod },
      total_hod_score: totalHod,
      performance_grade: grade,
      hod_evaluation: reviewData.hod_evaluation || 'Appraisal reviewed in accordance with AICTE PBAS norms.',
      hod_recommendations: Array.isArray(reviewData.hod_recommendations)
        ? reviewData.hod_recommendations
        : [reviewData.recommendation || 'Recommended for Annual Performance Increment']
    };

    liveStore.pbsaAppraisals[idx] = updated;
    liveStore.lastUpdated = new Date().toISOString();

    try {
      await db.query(
        `UPDATE pbsa_appraisals SET
          status = $1,
          review_date = $2,
          category_1 = $3,
          category_2 = $4,
          category_3 = $5,
          total_hod_score = $6,
          performance_grade = $7,
          hod_evaluation = $8,
          hod_recommendations = $9,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $10`,
        [
          updated.status, updated.review_date, JSON.stringify(updated.category_1),
          JSON.stringify(updated.category_2), JSON.stringify(updated.category_3),
          updated.total_hod_score, updated.performance_grade, updated.hod_evaluation,
          JSON.stringify(updated.hod_recommendations), appraisalId
        ]
      );
    } catch (e) {}

    return updated;
  },

  // --------------------------------------------------------------------------
  // PBSA Sub-feature: Research Papers & Publications
  // --------------------------------------------------------------------------
  addResearchPaper: async function (appraisalIdOrFacultyId, paperData) {
    let appraisal = null;
    const numId = parseInt(appraisalIdOrFacultyId, 10);
    if (!isNaN(numId)) {
      appraisal = liveStore.pbsaAppraisals.find(a => a.id === numId);
    }
    if (!appraisal) {
      const q = String(appraisalIdOrFacultyId).trim().toLowerCase();
      appraisal = liveStore.pbsaAppraisals.find(a =>
        a.faculty_id.toLowerCase() === q ||
        a.faculty_name.toLowerCase().includes(q)
      );
    }
    if (!appraisal) return null;

    if (!Array.isArray(appraisal.research_papers)) {
      appraisal.research_papers = [];
    }

    const newPaper = {
      id: Date.now(),
      title: paperData.title || 'Untitled Research Article',
      authors: paperData.authors || appraisal.faculty_name,
      journal_conference_name: paperData.journal_conference_name || 'Academic Journal',
      indexing: paperData.indexing || 'Scopus / Peer-Reviewed',
      year: parseInt(paperData.year, 10) || new Date().getFullYear(),
      issn_isbn: paperData.issn_isbn || 'N/A',
      doi_url: paperData.doi_url || '',
      document_url: paperData.document_url || '',
      pdf_name: paperData.pdf_name || '',
      points_claimed: parseFloat(paperData.points_claimed) || 15.0,
      status: 'Submitted for HOD Verification',
      created_at: new Date().toISOString()
    };

    appraisal.research_papers.unshift(newPaper);
    liveStore.lastUpdated = new Date().toISOString();
    return newPaper;
  },

  deleteResearchPaper: async function (appraisalIdOrFacultyId, paperId) {
    const numId = parseInt(appraisalIdOrFacultyId, 10);
    const pId = parseInt(paperId, 10);
    let appraisal = !isNaN(numId)
      ? liveStore.pbsaAppraisals.find(a => a.id === numId)
      : liveStore.pbsaAppraisals.find(a => a.faculty_id.toLowerCase() === String(appraisalIdOrFacultyId).toLowerCase());

    if (!appraisal || !Array.isArray(appraisal.research_papers)) return false;

    const initialLen = appraisal.research_papers.length;
    appraisal.research_papers = appraisal.research_papers.filter(p => p.id !== pId);
    liveStore.lastUpdated = new Date().toISOString();
    return appraisal.research_papers.length < initialLen;
  },

  // --------------------------------------------------------------------------
  // PBSA Sub-feature: Supporting Documents & Certification Proofs
  // --------------------------------------------------------------------------
  addSupportingDocument: async function (appraisalIdOrFacultyId, docData) {
    let appraisal = null;
    const numId = parseInt(appraisalIdOrFacultyId, 10);
    if (!isNaN(numId)) {
      appraisal = liveStore.pbsaAppraisals.find(a => a.id === numId);
    }
    if (!appraisal) {
      const q = String(appraisalIdOrFacultyId).trim().toLowerCase();
      appraisal = liveStore.pbsaAppraisals.find(a =>
        a.faculty_id.toLowerCase() === q ||
        a.faculty_name.toLowerCase().includes(q)
      );
    }
    if (!appraisal) return null;

    if (!Array.isArray(appraisal.supporting_documents)) {
      appraisal.supporting_documents = [];
    }

    const newDoc = {
      id: Date.now(),
      category: docData.category || 'General Academic Proof',
      title: docData.title || 'Supporting Document',
      description: docData.description || '',
      file_url: docData.file_url || '',
      file_name: docData.file_name || 'document.pdf',
      file_size: docData.file_size || null,
      uploaded_at: new Date().toISOString().split('T')[0]
    };

    appraisal.supporting_documents.unshift(newDoc);
    liveStore.lastUpdated = new Date().toISOString();
    return newDoc;
  },

  deleteSupportingDocument: async function (appraisalIdOrFacultyId, docId) {
    const numId = parseInt(appraisalIdOrFacultyId, 10);
    const dId = parseInt(docId, 10);
    let appraisal = !isNaN(numId)
      ? liveStore.pbsaAppraisals.find(a => a.id === numId)
      : liveStore.pbsaAppraisals.find(a => a.faculty_id.toLowerCase() === String(appraisalIdOrFacultyId).toLowerCase());

    if (!appraisal || !Array.isArray(appraisal.supporting_documents)) return false;

    const initialLen = appraisal.supporting_documents.length;
    appraisal.supporting_documents = appraisal.supporting_documents.filter(d => d.id !== dId);
    liveStore.lastUpdated = new Date().toISOString();
    return appraisal.supporting_documents.length < initialLen;
  },

  /**
   * Auto-aggregate PBSA Appraisal Evidence from Multi-Year Subjects & LinkedIn Career Timeline
   */
  getPbsaAutoEvidence: async function (facultyId, academicYear = 'ALL') {
    const timetableService = require('./timetable.service');
    const facultyTimelineService = require('./facultyTimeline.service');
    const { SUBJECT_ALLOTMENTS_SEED } = require('../data/spreadsheetSeeds');
    const { normalizeAcademicYear } = require('../utils/academicYear');

    const resolvedId = await timetableService.resolveFacultyId(facultyId) || String(facultyId || '').trim();
    const upperId = String(resolvedId).toUpperCase();
    const normAY = normalizeAcademicYear(academicYear);

    let courses = [];
    try {
      const subRes = await db.query(
        `SELECT s.subject_id, s.code, s.name, COALESCE(sa.semester, s.semester) AS semester,
                COALESCE(sa.section, s.section, 'A') AS section,
                COALESCE(sa.academic_year, s.academic_year, '2026-2027') AS academic_year,
                COALESCE(s.credits, 0) AS credits,
                s.credits_display,
                COALESCE(s.is_audit, FALSE) AS is_audit,
                COALESCE(s.hours_per_week, s.credits, 3) AS weekly_hours,
                s.registered_students_count,
                s.see_max_marks,
                CASE WHEN sa.faculty_id = $1 THEN COALESCE(sa.role, 'Course Incharge') ELSE 'Co-Instructor' END AS role
         FROM subject_allocations sa
         JOIN subjects s ON sa.subject_id = s.subject_id
         WHERE (UPPER(sa.faculty_id) = UPPER($1) OR UPPER(sa.assistant_faculty_id) = UPPER($1))
           AND ($2::varchar IS NULL OR COALESCE(sa.academic_year, s.academic_year, '2026-2027') = $2)
         ORDER BY academic_year DESC, semester ASC, s.code ASC`,
        [resolvedId, normAY || null]
      );
      courses = subRes.rows || [];
    } catch (_) {}

    if (courses.length === 0) {
      courses = SUBJECT_ALLOTMENTS_SEED
        .filter(c => {
          const ids = (c.faculty_ids || []).map(x => String(x).toUpperCase());
          const matchesFac = ids.includes(upperId) || (upperId === 'FAC-01' && ids.includes('ISDT24'));
          const matchesAY = !normAY || c.academic_year === normAY;
          return matchesFac && matchesAY;
        })
        .map((c, idx) => ({
          subject_id: 9000 + idx,
          code: c.code,
          name: c.name,
          semester: c.semester,
          section: c.section,
          academic_year: c.academic_year,
          credits: c.credits,
          credits_display: c.credits_display,
          is_audit: c.is_audit,
          weekly_hours: c.hours_per_week,
          registered_students_count: c.registered_students_count,
          see_max_marks: c.see_max_marks,
          role: (c.faculty_ids && String(c.faculty_ids[0]).toUpperCase() === upperId) ? 'Course Incharge' : 'Co-Instructor'
        }));
    }

    const scholarSyncService = require('./scholarSync.service');
    const timeline = await facultyTimelineService.getFacultyTimeline(resolvedId);
    const pubData = await scholarSyncService.getFacultyPublications(resolvedId);
    const scholarPubs = pubData.publications || [];
    const totalWeeklyHours = courses.reduce((sum, c) => sum + (Number(c.weekly_hours) || 0), 0);
    const totalStudents = courses.reduce((sum, c) => sum + (Number(c.registered_students_count) || 0), 0);
    const seeEvaluatedCount = courses.filter(c => c.see_max_marks && Number(c.see_max_marks) > 0).length;
    const endorsedTotal = (timeline.skills || []).reduce((sum, s) => sum + (Number(s.endorsements) || 0), 0);

    return {
      faculty_id: timeline.faculty_id || resolvedId,
      academic_year: normAY || 'ALL',
      courses,
      publications: scholarPubs,
      scholar_metrics: {
        scholar_url: pubData.scholar_url,
        citations_all: pubData.citations_all || 0,
        h_index: pubData.h_index || 0,
        i10_index: pubData.i10_index || 0
      },
      timeline: {
        headline: timeline.headline,
        total_experience_label: timeline.total_experience_label,
        experiences: timeline.experiences || [],
        education: timeline.education || [],
        skills: timeline.skills || []
      },
      metrics: {
        courses_taught_count: courses.length,
        total_weekly_hours: totalWeeklyHours,
        students_taught_total: totalStudents,
        see_courses_count: seeEvaluatedCount,
        career_roles_count: (timeline.experiences || []).length,
        skill_endorsements_total: endorsedTotal,
        publications_count: scholarPubs.length,
        citations_all: pubData.citations_all || 0
      },
      suggested_scores: {
        lectures_contact_hours: Math.min(50, Math.max(30, 32 + Math.round(totalWeeklyHours * 0.6))),
        exam_duties: Math.min(20, Math.max(12, 12 + seeEvaluatedCount)),
        conferences_patents: Math.min(25, Math.max(10, 10 + scholarPubs.filter(p => p.pub_type === 'Conference').length * 3)),
        journal_publications: Math.min(25, Math.max(0, scholarPubs.length * 4)),
        dept_responsibilities: Math.min(35, Math.max(18, 18 + Math.round(courses.length * 1.5)))
      }
    };
  },
  _liveStore: liveStore
};

module.exports = AcademicGovernanceService;
