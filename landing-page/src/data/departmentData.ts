/**
 * ============================================================================
 * OFFICIAL DEPARTMENT CONTENT & EDITABLE DATA CONFIGURATION
 * ============================================================================
 * Edit this file to update university logos, department images, faculty
 * details, laboratory descriptions, official resource links, and notices.
 *
 * NOTE: Do not add unverified rankings, placement statistics, or invented
 * faculty contact details. Optional placeholder fields are provided cleanly
 * for future official updates.
 */

export interface DepartmentFact {
  id: string;
  label: string;
  value: string;
  detail: string;
}

export interface FocusArea {
  id: string;
  title: string;
  description: string;
}

export interface LaboratoryItem {
  id: string;
  name: string;
  image: string;
  alt: string;
  shortDescription: string;
  detailsNote: string;
  editableFields: {
    roomCode: string;
    usageFocus: string;
  };
}

export type FacultyCategory = 'Professors' | 'Assistant Professors' | 'Senior Lecturer';

export interface FacultyMember {
  id: string;
  name: string;
  designation: string;
  category: FacultyCategory;
  /**
   * Add a local path (e.g., '/images/faculty/jagadeesh-pujari.jpg') once the
   * official photograph is placed in /public/images/faculty/.
   * Leave empty ('') to display a clean academic monogram avatar without 404 errors.
   */
  image: string;
  /** Editable placeholder: leave empty until officially supplied */
  specialization: string;
  /** Editable placeholder: leave empty until officially supplied */
  email: string;
  /** Editable placeholder: leave empty until officially supplied */
  qualification: string;
  /** Editable placeholder: faculty or department-aligned academic quote */
  quote?: string;
}

export interface SyllabusLink {
  id: string;
  title: string;
  academicYear: string;
  url: string;
}

export interface DepartmentResource {
  id: string;
  title: string;
  description: string;
  actionType: 'scroll' | 'external' | 'syllabus' | 'placeholder';
  target?: string;
  note?: string;
}

export interface ProgramOutcomeItem {
  code: string;
  title: string;
  description: string;
}

export type AnnouncementCategory =
  | 'Department announcements'
  | 'Academic timetable updates'
  | 'Syllabus updates'
  | 'Workshops and technical events'
  | 'Student activities';

export interface AnnouncementItem {
  id: string;
  category: AnnouncementCategory;
  title: string;
  summary: string;
  dateLabel: string;
  isEditableSample: boolean;
}

/* -------------------------------------------------------------------------- */
/* 1. BRANDING, ASSETS & OFFICIAL CONTACT DETAILS                             */
/* -------------------------------------------------------------------------- */
export const DEPARTMENT_INFO = {
  shortName: 'WorkSphere',
  departmentName: 'Department of Information Science & Engineering',
  departmentFullAnd: 'Department of Information Science and Engineering',
  institutionName: 'SDM College of Engineering and Technology, Dharwad',
  institutionShort: 'SDM CET, Dharwad',
  addressLines: [
    'Department of Information Science & Engineering',
    'SDM College of Engineering and Technology',
    'Dhavalagiri, Dharwad, Karnataka',
  ],
  /** Official department phone number */
  phone: '9480750607',
  /** Update this path to replace the university logo across navbar, login, and footer */
  logoPath: '/images/sdmcet-crest.svg',
  logoAlt: 'SDM College of Engineering and Technology Crest',
  /** Update this path to replace the Hero & Login department entrance photograph */
  heroImagePath: '/images/department-main.jpg',
  heroImageAlt: 'Entrance to the Department of Information Science and Engineering at SDM CET, Dharwad',
  established: 2000,
  initialIntake: 30,
  currentIntake: 60,
  hodName: 'Dr. Jagadeesh Pujari',
  programName: 'Bachelor of Engineering in Information Science and Engineering',
  researchStatus:
    'The department is recognized as a research centre by Visvesvaraya Technological University, Belagavi.',
  accreditationSummary:
    'The department has been accredited by the National Board of Accreditation for academic years 2020–2021, 2021–2022, 2022–2023, and further accredited for 2023–2024, 2024–2025, and 2025–2026.',
  /** Editable office hours placeholder */
  officeHours: [
    { day: 'Monday – Friday', hours: '9:00 AM – 5:00 PM (Editable)' },
    { day: 'Saturday', hours: '9:00 AM – 1:00 PM (Editable)' },
  ],
  mapsQueryUrl:
    'https://www.google.com/maps/search/?api=1&query=SDM+College+of+Engineering+and+Technology+Dharwad+Karnataka',
};

export const HERO_CONTENT = {
  welcomeKicker: 'Welcome to',
  title: 'Department of Information Science & Engineering',
  subtitle: 'SDM College of Engineering and Technology, Dharwad',
  supportingText:
    'Developing competent Information Technology Engineers through contemporary education, research, practical learning, and professional values.',
};

export const ABOUT_CONTENT = {
  paragraph:
    'The Department of Information Science and Engineering was established in 2000 with an initial intake of 30 students. The department now offers the Bachelor of Engineering program in Information Science and Engineering with a current intake of 60 students. It is recognized as a research centre by Visvesvaraya Technological University, Belagavi, and has received National Board of Accreditation accreditation.',
  facts: [
    {
      id: 'established',
      label: 'Established',
      value: '2000',
      detail: 'Founded with an initial intake of 30 students',
    },
    {
      id: 'program',
      label: 'Program Offered',
      value: 'B.E. in ISE',
      detail: 'Bachelor of Engineering in Information Science and Engineering',
    },
    {
      id: 'intake',
      label: 'Current Intake',
      value: '60',
      detail: 'Undergraduate students admitted annually',
    },
    {
      id: 'research',
      label: 'Research Centre',
      value: 'VTU Recognized',
      detail: 'Recognized by Visvesvaraya Technological University, Belagavi',
    },
    {
      id: 'accreditation',
      label: 'Accreditation',
      value: 'NBA Accredited',
      detail: 'Accredited across 2020–2023 and 2023–2026 academic cycles',
    },
  ] as DepartmentFact[],
};

/* -------------------------------------------------------------------------- */
/* 2. VISION & MISSION (OFFICIAL TEXT)                                        */
/* -------------------------------------------------------------------------- */
export const VISION_MISSION = {
  vision:
    'To develop competent Information Technology Engineers having complete knowledge and skills in contemporary Information Technology and practices.',
  mission: [
    'Provide contextually relevant curricular content.',
    'Promote effective teaching and learning supported by modern educational tools and techniques.',
    'Enhance the research culture.',
    'Involve industrial expertise to connect classroom content with real-life situations.',
    'Inculcate ethics and develop soft skills for overall personality development.',
  ],
};

/* -------------------------------------------------------------------------- */
/* 3. ACADEMIC PROGRAM & INDICATIVE FOCUS AREAS (EDITABLE)                    */
/* -------------------------------------------------------------------------- */
export const ACADEMIC_PROGRAM = {
  title: 'Bachelor of Engineering in Information Science and Engineering',
  description:
    'The undergraduate B.E. program in Information Science and Engineering is designed to build a strong foundation in engineering fundamentals and contemporary information technology. Through structured coursework, laboratory practice, and project work, students develop analytical problem-solving capabilities, research aptitude, ethical judgment, effective communication, and collaborative teamwork skills.',
  focusAreasNote:
    'Indicative academic focus areas listed below represent core curricular themes (editable) and are not presented as formal separate specializations.',
  focusAreas: [
    {
      id: 'it',
      title: 'Information Technology',
      description:
        'Core principles of information processing, systems architecture, and contemporary IT infrastructure practices.',
    },
    {
      id: 'software',
      title: 'Software and Application Development',
      description:
        'Structured programming, software engineering methodologies, database design, and maintainable application development.',
    },
    {
      id: 'data',
      title: 'Data and Computing',
      description:
        'Data structures, algorithmic reasoning, information organization, and analytical computing fundamentals.',
    },
    {
      id: 'networks',
      title: 'Networks and Emerging Technologies',
      description:
        'Computer communication networks, distributed systems, and evolving enterprise computing technologies.',
    },
    {
      id: 'research',
      title: 'Research and Innovation',
      description:
        'Guided inquiry, technical seminars, and project-based exploration aligned with VTU research centre standards.',
    },
    {
      id: 'ethics',
      title: 'Professional Skills and Ethics',
      description:
        'Engineering ethics, technical communication, soft skills, and multidisciplinary teamwork for professional readiness.',
    },
  ] as FocusArea[],
};

/* -------------------------------------------------------------------------- */
/* 4. LABORATORIES & INFRASTRUCTURE (EDITABLE PLACEHOLDER LABELS)             */
/* -------------------------------------------------------------------------- */
// NOTE: Replace these placeholder laboratory names and descriptions with the
// official laboratory names from the department's infrastructure document.
export const LABORATORIES: LaboratoryItem[] = [
  {
    id: 'lab-1',
    name: 'Information Science Laboratory',
    image: '/images/lab-1.jpg',
    alt: 'Students working on desktop workstations inside the Information Science Laboratory at SDM CET',
    shortDescription:
      'Dedicated computing laboratory equipped with individual student workstations, overhead projection, and structured seating for core programming and curriculum practicals.',
    detailsNote:
      'Placeholder label — replace with the official laboratory name, room number, and hardware specifications from the department infrastructure document.',
    editableFields: {
      roomCode: 'ISE Lab 01 (Editable)',
      usageFocus: 'Core Undergraduate Practicals & Programming Sessions',
    },
  },
  {
    id: 'lab-2',
    name: 'Computing and Software Laboratory',
    image: '/images/lab-2.jpg',
    alt: 'Students presenting project work with overhead projection inside the Computing and Software Laboratory',
    shortDescription:
      'Collaborative software development and project demonstration space supporting database management, application design, and team-based technical reviews.',
    detailsNote:
      'Placeholder label — replace with the official laboratory name, software suite inventory, and faculty-in-charge details from the department infrastructure document.',
    editableFields: {
      roomCode: 'ISE Lab 02 (Editable)',
      usageFocus: 'Software Engineering, DBMS & Mini-Project Presentations',
    },
  },
  {
    id: 'lab-3',
    name: 'Networks and Technology Laboratory',
    image: '/images/lab-3.jpg',
    alt: 'Laboratory session with students seated at networked desktop systems and whiteboard instruction',
    shortDescription:
      'Instructional computing facility designed for networked systems coursework, laboratory assessments, and guided hands-on technical sessions.',
    detailsNote:
      'Placeholder label — replace with the official laboratory name and infrastructure particulars from the department infrastructure document.',
    editableFields: {
      roomCode: 'ISE Lab 03 (Editable)',
      usageFocus: 'Networking, Systems Programming & Technical Assessments',
    },
  },
];

/* -------------------------------------------------------------------------- */
/* 5. FACULTY DIRECTORY (OFFICIAL NAMES & DESIGNATIONS ONLY)                  */
/* -------------------------------------------------------------------------- */
export const FACULTY_MEMBERS: FacultyMember[] = [
  {
    id: 'jagadeesh-pujari',
    name: 'Dr. Jagadeesh Pujari',
    designation: 'HOD & Professor',
    category: 'Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Developing competent Information Technology Engineers having complete knowledge and skills in contemporary Information Technology and practices.',
  },
  {
    id: 'sangappa-biradar',
    name: 'Dr. Sangappa Ramachandra Biradar',
    designation: 'Professor',
    category: 'Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Promoting effective teaching and learning supported by modern educational tools, research culture, and academic rigor.',
  },
  {
    id: 'pushpalatha-nikkam',
    name: 'Dr. Pushpalatha S. Nikkam',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Providing contextually relevant curricular content that bridges engineering foundations with contemporary software practice.',
  },
  {
    id: 'varsha-jadhav',
    name: 'Dr. Varsha S Jadhav',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Enhancing the departmental research culture through guided inquiry and collaborative student innovation.',
  },
  {
    id: 'deepa-bendigeri',
    name: 'Dr. Deepa Bendigeri',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Connecting classroom learning with real-life engineering challenges and structured problem-solving.',
  },
  {
    id: 'anita-dixit',
    name: 'Dr. Anita Dixit',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '/assets/aistudio/WhatsApp_Image_2026-11-13_at_10.20.33_PM_00beae52.jpeg',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Inculcating engineering ethics and nurturing analytical depth for holistic student development.',
  },
  {
    id: 'sachidanand-joshi',
    name: 'Dr. Sachidanand S. Joshi',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Fostering technical excellence and practical computing fluency through hands-on laboratory mentorship.',
  },
  {
    id: 'arati-nayak',
    name: 'Prof. Arati S. Nayak',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Supporting continuous academic growth with modern pedagogical techniques and collaborative teamwork.',
  },
  {
    id: 'rajashekarappa',
    name: 'Dr. Rajashekarappa',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '/assets/aistudio/WhatsApp_Image_2026-11-13_at_10.20.41_PM_becd0c8f.jpeg',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Advancing computing scholarship and mentoring students toward research and industry readiness.',
  },
  {
    id: 'pratibha-nadiger',
    name: 'Prof. Pratibha A. Nadiger',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Developing soft skills, communication, and ethical values alongside strong core engineering fundamentals.',
  },
  {
    id: 'tanweer-ahmed',
    name: 'Prof. Tanweer Ahmed',
    designation: 'Senior Lecturer',
    category: 'Senior Lecturer',
    image: '',
    specialization: '',
    email: '',
    qualification: '',
    quote:
      'Guiding students through foundational computing coursework and practical laboratory execution.',
  },
];

/* -------------------------------------------------------------------------- */
/* 6. OFFICIAL SYLLABUS & DEPARTMENT RESOURCES                                */
/* -------------------------------------------------------------------------- */
export const SYLLABUS_LINKS: SyllabusLink[] = [
  {
    id: 'first-year',
    title: 'First Year UG Syllabus',
    academicYear: '2026–27',
    url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20I%20Year%20Syllabus%202026-27.pdf',
  },
  {
    id: 'second-year',
    title: 'Second Year UG Syllabus',
    academicYear: '2026–27',
    url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20II%20Year%20Syllabus%202026-27.pdf',
  },
  {
    id: 'third-year',
    title: 'Third Year UG Syllabus',
    academicYear: '2026–27',
    url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20III%20Year%20Syllabus%202026-27.pdf',
  },
  {
    id: 'fourth-year',
    title: 'Fourth Year UG Syllabus',
    academicYear: '2026–27',
    url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20IV%20Year%20Syllabus%202026-27.pdf',
  },
];

export const DEPARTMENT_RESOURCES: DepartmentResource[] = [
  {
    id: 'res-vision-mission',
    title: 'Vision and Mission',
    description:
      'Official department vision statement and five core mission objectives guiding academic delivery.',
    actionType: 'scroll',
    target: '#vision-mission',
  },
  {
    id: 'res-peo',
    title: 'Program Educational Objectives',
    description:
      'Long-term career and professional accomplishments expected of Information Science & Engineering graduates.',
    actionType: 'placeholder',
    note: 'Link the official PEO PDF or insert official PEO statements in src/data/departmentData.ts once finalized for the current academic cycle.',
  },
  {
    id: 'res-po',
    title: 'Program Outcomes',
    description:
      'Twelve graduate attributes spanning engineering knowledge, problem analysis, design, ethics, and lifelong learning.',
    actionType: 'scroll',
    target: '#program-outcomes',
  },
  {
    id: 'res-pso',
    title: 'Program Specific Outcomes',
    description:
      'Information Science & Engineering discipline-specific competencies defined by the department.',
    actionType: 'placeholder',
    note: 'Attach the official Program Specific Outcomes (PSOs) PDF URL or official text in src/data/departmentData.ts.',
  },
  {
    id: 'res-syllabus',
    title: 'UG Syllabus (2026–27)',
    description:
      'Official SDM CET Information Science & Engineering undergraduate syllabus documents for Years I through IV.',
    actionType: 'syllabus',
    target: '#syllabus-documents',
  },
  {
    id: 'res-timetable',
    title: 'Timetable',
    description:
      'Semester-wise academic class and laboratory schedules for B.E. Information Science & Engineering.',
    actionType: 'placeholder',
    note: 'Replace this placeholder with direct links to the current semester timetable PDF files in src/data/departmentData.ts.',
  },
  {
    id: 'res-infrastructure',
    title: 'Infrastructure',
    description:
      'Department computing laboratories, instructional classrooms, and VTU research centre facilities.',
    actionType: 'scroll',
    target: '#laboratories',
  },
];

/** Editable links for Timetable and Infrastructure documents */
export const EDITABLE_DOCUMENT_LINKS = [
  {
    id: 'doc-timetable-odd',
    label: 'Odd Semester Timetable (Editable Link)',
    status: 'Awaiting official PDF URL',
    url: '',
  },
  {
    id: 'doc-timetable-even',
    label: 'Even Semester Timetable (Editable Link)',
    status: 'Awaiting official PDF URL',
    url: '',
  },
  {
    id: 'doc-infrastructure',
    label: 'Laboratory Infrastructure Document (Editable Link)',
    status: 'Awaiting official PDF URL',
    url: '',
  },
];

/* -------------------------------------------------------------------------- */
/* 7. PROGRAM OUTCOMES (STANDARD NBA / VTU GRADUATE ATTRIBUTES)               */
/* -------------------------------------------------------------------------- */
export const PROGRAM_OUTCOMES: ProgramOutcomeItem[] = [
  {
    code: 'PO1',
    title: 'Engineering knowledge',
    description:
      'Apply the knowledge of mathematics, science, engineering fundamentals, and an engineering specialization to the solution of complex engineering problems.',
  },
  {
    code: 'PO2',
    title: 'Problem analysis',
    description:
      'Identify, formulate, review research literature, and analyze complex engineering problems reaching substantiated conclusions using first principles of mathematics, natural sciences, and engineering sciences.',
  },
  {
    code: 'PO3',
    title: 'Design and development of solutions',
    description:
      'Design solutions for complex engineering problems and design system components or processes that meet the specified needs with appropriate consideration for the public health and safety, and the cultural, societal, and environmental considerations.',
  },
  {
    code: 'PO4',
    title: 'Conducting investigations',
    description:
      'Use research-based knowledge and research methods including design of experiments, analysis and interpretation of data, and synthesis of the information to provide valid conclusions.',
  },
  {
    code: 'PO5',
    title: 'Modern tool usage',
    description:
      'Create, select, and apply appropriate techniques, resources, and modern engineering and IT tools including prediction and modeling to complex engineering activities with an understanding of the limitations.',
  },
  {
    code: 'PO6',
    title: 'Engineering and society',
    description:
      'Apply reasoning informed by the contextual knowledge to assess societal, health, safety, legal and cultural issues and the consequent responsibilities relevant to the professional engineering practice.',
  },
  {
    code: 'PO7',
    title: 'Environment and sustainability',
    description:
      'Understand the impact of the professional engineering solutions in societal and environmental contexts, and demonstrate the knowledge of, and need for sustainable development.',
  },
  {
    code: 'PO8',
    title: 'Ethics',
    description:
      'Apply ethical principles and commit to professional ethics and responsibilities and norms of the engineering practice.',
  },
  {
    code: 'PO9',
    title: 'Individual and teamwork',
    description:
      'Function effectively as an individual, and as a member or leader in diverse teams, and in multidisciplinary settings.',
  },
  {
    code: 'PO10',
    title: 'Communication',
    description:
      'Communicate effectively on complex engineering activities with the engineering community and with society at large, such as, being able to comprehend and write effective reports and design documentation, make effective presentations, and give and receive clear instructions.',
  },
  {
    code: 'PO11',
    title: 'Project management and finance',
    description:
      'Demonstrate knowledge and understanding of the engineering and management principles and apply these to one’s own work, as a member and leader in a team, to manage projects and in multidisciplinary environments.',
  },
  {
    code: 'PO12',
    title: 'Lifelong learning',
    description:
      'Recognize the need for, and have the preparation and ability to engage in independent and life-long learning in the broadest context of technological change.',
  },
];

/* -------------------------------------------------------------------------- */
/* 8. SAMPLE PLACEHOLDER ANNOUNCEMENTS (CLEARLY LABELED AS EDITABLE)          */
/* -------------------------------------------------------------------------- */
export const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-dept',
    category: 'Department announcements',
    title: 'Sample Department Notice — Circular & Academic Guidelines',
    summary:
      'Editable placeholder for official notices from the Head of Department regarding semester commencement, mentorship allotment, or departmental circulars.',
    dateLabel: 'Editable Date',
    isEditableSample: true,
  },
  {
    id: 'ann-timetable',
    category: 'Academic timetable updates',
    title: 'Sample Timetable Update — Semester Class & Laboratory Schedule',
    summary:
      'Editable placeholder for updates to theory lecture slots, laboratory batches, and classroom allocations across semesters.',
    dateLabel: 'Editable Date',
    isEditableSample: true,
  },
  {
    id: 'ann-syllabus',
    category: 'Syllabus updates',
    title: 'UG Syllabus Reference — 2026–27 Academic Curriculum Available',
    summary:
      'Editable placeholder highlighting curriculum updates and referencing the official 2026–27 First through Fourth Year UG Syllabus documents in the Resources section.',
    dateLabel: 'Editable Date',
    isEditableSample: true,
  },
  {
    id: 'ann-workshop',
    category: 'Workshops and technical events',
    title: 'Sample Technical Event — Industry Expert Talk / Workshop',
    summary:
      'Editable placeholder for upcoming technical seminars, guest lectures with industry practitioners, and faculty-coordinated workshops.',
    dateLabel: 'Editable Date',
    isEditableSample: true,
  },
  {
    id: 'ann-student',
    category: 'Student activities',
    title: 'Sample Student Activity — Technical Club & Project Exhibition',
    summary:
      'Editable placeholder for student association activities, coding sessions, mini-project demonstrations, and co-curricular announcements.',
    dateLabel: 'Editable Date',
    isEditableSample: true,
  },
];
