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
  /** Optional cropped/focused square portrait avatar for circular and preview badges */
  avatar?: string;
  /** Editable placeholder: leave empty until officially supplied */
  specialization: string;
  /** Editable placeholder: leave empty until officially supplied */
  email: string;
  /** Editable placeholder: leave empty until officially supplied */
  qualification: string;
  /** Editable placeholder: faculty or department-aligned academic quote */
  quote?: string;
  /** Faculty cabin number and location (e.g., 'Cabin 204, 2nd Floor, IT Block') */
  cabin?: string;
  /** Student consultation / office hours */
  consultationHours?: string;
  /** Custom CSS object-position for spotlight frame (e.g., 'center 42%') */
  imagePosition?: string;
}

export interface ObjectiveStatement {
  code: string;
  title: string;
  description: string;
}

export interface QuestionPaperItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  examType: 'IA-1' | 'IA-2' | 'IA-3' | 'SEE';
  academicYear: string; // e.g., '2024–25', '2023–24'
  fileUrl: string;
  solutionKeyUrl?: string; // Optional scheme of evaluation
}

export interface YearResourceBundle {
  yearNumber: 1 | 2 | 3 | 4;
  yearTitle: string; // e.g. "3rd Year B.E."
  semesters: string; // e.g. "5th & 6th Semesters"
  scheme: string;    // e.g. "2022 NEP Autonomous"
  timetables: {
    title: string;
    semesterType: 'Odd Semester' | 'Even Semester';
    academicYear: string;
    url: string;
  }[];
  syllabus: {
    title: string;
    description: string;
    url: string;
  }[];
  questionPapers: QuestionPaperItem[];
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

export const PROGRAM_EDUCATIONAL_OBJECTIVES: ObjectiveStatement[] = [
  {
    code: 'PEO-1',
    title: 'Core Technical Competence & Problem Solving',
    description:
      'Graduates will apply foundational principles of mathematics, computing, and information science to design, develop, and test efficient algorithmic and software solutions for complex engineering problems.',
  },
  {
    code: 'PEO-2',
    title: 'Professional Growth & Leadership in Industry',
    description:
      'Graduates will demonstrate professional ethics, leadership qualities, effective technical communication, and collaborative abilities in multidisciplinary and agile industry team environments.',
  },
  {
    code: 'PEO-3',
    title: 'Lifelong Learning & Applied Research',
    description:
      'Graduates will engage in continuous professional development, higher education, research, and self-directed learning to adapt to evolving computing architectures and emerging paradigms.',
  },
];

export const PROGRAM_SPECIFIC_OUTCOMES: ObjectiveStatement[] = [
  {
    code: 'PSO-1',
    title: 'Software Systems Architecture & Engineering',
    description:
      'Ability to design, build, and evaluate complex software architectures, web platforms, and database applications using modern development frameworks, design patterns, and agile engineering practices.',
  },
  {
    code: 'PSO-2',
    title: 'Intelligent Systems, Networking & Security',
    description:
      'Ability to implement and deploy robust algorithms in Artificial Intelligence, Machine Learning, Cloud Infrastructure, and Information Security for contemporary enterprise computing platforms.',
  },
];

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
    image: '/images/faculty/jagadeesh-pujari.jpg',
    avatar: '/images/faculty/jagadeesh-pujari-avatar.jpg',
    imagePosition: 'center 42%',
    specialization: 'Image Processing, Pattern Recognition, Computer Vision',
    email: 'hod_ise@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech, B.E.',
    cabin: 'HOD Cabin, 2nd Floor, IT Block',
    consultationHours: 'Mon – Fri: 11:30 AM – 1:00 PM',
    quote:
      'Developing competent Information Technology Engineers having complete knowledge and skills in contemporary Information Technology and practices.',
  },
  {
    id: 'sangappa-biradar',
    name: 'Dr. Sangappa Ramachandra Biradar',
    designation: 'Professor',
    category: 'Professors',
    image: '',
    specialization: 'Wireless Sensor Networks, Ad-hoc Networks, IoT',
    email: 'srbiradar@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech',
    cabin: 'Cabin 202, 2nd Floor, IT Block',
    consultationHours: 'Mon, Wed, Fri: 2:30 PM – 4:30 PM',
    quote:
      'Promoting effective teaching and learning supported by modern educational tools, research culture, and academic rigor.',
  },
  {
    id: 'pushpalatha-nikkam',
    name: 'Dr. Pushpalatha S. Nikkam',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '/images/faculty/pushpalatha-nikkam.jpg',
    avatar: '/images/faculty/pushpalatha-nikkam-avatar.jpg',
    imagePosition: 'center 32%',
    specialization: 'Machine Learning, Data Mining, Bioinformatics',
    email: 'pushpalatha@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech',
    cabin: 'Cabin 204, 2nd Floor, IT Block',
    consultationHours: 'Tue, Thu: 2:00 PM – 4:00 PM',
    quote:
      'Providing contextually relevant curricular content that bridges engineering foundations with contemporary software practice.',
  },
  {
    id: 'varsha-jadhav',
    name: 'Dr. Varsha S Jadhav',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: 'Data Analytics, Cloud Computing, Algorithms',
    email: 'varsha_jadhav@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech',
    cabin: 'Cabin 205, 2nd Floor, IT Block',
    consultationHours: 'Mon, Wed: 3:00 PM – 5:00 PM',
    quote:
      'Enhancing the departmental research culture through guided inquiry and collaborative student innovation.',
  },
  {
    id: 'deepa-bendigeri',
    name: 'Dr. Deepa Bendigeri',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: 'Information Security, Cryptography, Blockchain',
    email: 'deepa_b@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech',
    cabin: 'Cabin 206, 2nd Floor, IT Block',
    consultationHours: 'Tue, Fri: 11:00 AM – 1:00 PM',
    quote:
      'Connecting classroom learning with real-life engineering challenges and structured problem-solving.',
  },
  {
    id: 'anita-dixit',
    name: 'Dr. Anita Dixit',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '/images/faculty/anita-dixit.jpg',
    avatar: '/images/faculty/anita-dixit-avatar.jpg',
    imagePosition: 'center 35%',
    specialization: 'Natural Language Processing, AI, Deep Learning',
    email: 'anita_dixit@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech',
    cabin: 'Cabin 207, 2nd Floor, IT Block',
    consultationHours: 'Wed, Thu: 2:00 PM – 4:00 PM',
    quote:
      'Inculcating engineering ethics and nurturing analytical depth for holistic student development.',
  },
  {
    id: 'sachidanand-joshi',
    name: 'Dr. Sachidanand S. Joshi',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: 'Operating Systems, Distributed Systems, Cloud Infrastructure',
    email: 's_joshi@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech',
    cabin: 'Cabin 208, 2nd Floor, IT Block',
    consultationHours: 'Mon, Thu: 3:30 PM – 5:00 PM',
    quote:
      'Fostering technical excellence and practical computing fluency through hands-on laboratory mentorship.',
  },
  {
    id: 'arati-nayak',
    name: 'Prof. Arati S. Nayak',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: 'Computer Networks, Database Systems, Web Technologies',
    email: 'arati_nayak@sdmcet.ac.in',
    qualification: 'M.Tech, (Ph.D.)',
    cabin: 'Cabin 209, 2nd Floor, IT Block',
    consultationHours: 'Tue, Thu: 10:30 AM – 12:30 PM',
    quote:
      'Supporting continuous academic growth with modern pedagogical techniques and collaborative teamwork.',
  },
  {
    id: 'rajashekarappa',
    name: 'Dr. Rajashekarappa',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '/assets/aistudio/WhatsApp_Image_2026-11-13_at_10.20.41_PM_becd0c8f.jpeg',
    imagePosition: 'center 35%',
    specialization: 'Software Engineering, Object-Oriented Modeling, Agile Methodologies',
    email: 'rajashekarappa@sdmcet.ac.in',
    qualification: 'Ph.D., M.Tech',
    cabin: 'Cabin 210, 2nd Floor, IT Block',
    consultationHours: 'Mon, Wed: 2:00 PM – 4:00 PM',
    quote:
      'Advancing computing scholarship and mentoring students toward research and industry readiness.',
  },
  {
    id: 'pratibha-nadiger',
    name: 'Prof. Pratibha A. Nadiger',
    designation: 'Assistant Professor',
    category: 'Assistant Professors',
    image: '',
    specialization: 'Data Structures, Python for Data Science, Algorithms',
    email: 'pratibha_nadiger@sdmcet.ac.in',
    qualification: 'M.Tech, (Ph.D.)',
    cabin: 'Cabin 211, 2nd Floor, IT Block',
    consultationHours: 'Tue, Fri: 3:00 PM – 5:00 PM',
    quote:
      'Developing soft skills, communication, and ethical values alongside strong core engineering fundamentals.',
  },
  {
    id: 'tanweer-ahmed',
    name: 'Prof. Tanweer Ahmed',
    designation: 'Senior Lecturer',
    category: 'Senior Lecturer',
    image: '/images/faculty/tanweer-ahmed.jpg',
    avatar: '/images/faculty/tanweer-ahmed-avatar.jpg',
    imagePosition: 'center 25%',
    specialization: 'Core Programming, Systems Software, Microprocessors',
    email: 'tanweer_ahmed@sdmcet.ac.in',
    qualification: 'M.Tech, B.E.',
    cabin: 'Cabin 212, 2nd Floor, IT Block',
    consultationHours: 'Mon – Thu: 12:00 PM – 1:30 PM',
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
/* 9. ACADEMIC YEAR RESOURCES (STRONG TYPING FOR YEARS 1 TO 4)                */
/* -------------------------------------------------------------------------- */
export const ACADEMIC_YEAR_RESOURCES: Record<1 | 2 | 3 | 4, YearResourceBundle> = {
  1: {
    yearNumber: 1,
    yearTitle: '1st Year B.E.',
    semesters: '1st & 2nd Semesters (Basic Sciences & Computing Foundations)',
    scheme: '2022 NEP Autonomous Scheme',
    timetables: [
      {
        title: '1st Semester Class & Lab Schedule (Sections A & B)',
        semesterType: 'Odd Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-1st-sem-odd.pdf',
      },
      {
        title: '2nd Semester Class & Lab Schedule (Sections A & B)',
        semesterType: 'Even Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-2nd-sem-even.pdf',
      },
    ],
    syllabus: [
      {
        title: 'First Year UG Syllabus (2026–27)',
        description:
          'Official SDM CET autonomous curriculum covering Mathematics for Computing, C Programming, Engineering Physics/Chemistry, and Professional Communication.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20I%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Basic Science & Engineering Foundations Scheme Copy',
        description:
          'NEP autonomous teaching and examination scheme with course credits, Course Outcomes (COs), and continuous assessment framework.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20I%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Bloom’s Taxonomy & Course Assessment Guidelines',
        description:
          'Institutional guidelines on question paper setting, cognitive levels (L1–L4), and rubric-based laboratory grading.',
        url: 'https://sdmcet.ac.in/downloads/blooms-taxonomy-assessment-guidelines.pdf',
      },
    ],
    questionPapers: [
      {
        id: 'pyq-1-mat1-ia1',
        subjectCode: '22MATS11',
        subjectName: 'Mathematics for Computing-I',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/22MATS11_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/22MATS11_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-1-mat1-ia2',
        subjectCode: '22MATS11',
        subjectName: 'Mathematics for Computing-I',
        examType: 'IA-2',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/22MATS11_IA2.pdf',
      },
      {
        id: 'pyq-1-mat1-see',
        subjectCode: '22MATS11',
        subjectName: 'Mathematics for Computing-I',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/22MATS11_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/22MATS11_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-1-pop-ia1',
        subjectCode: '22POP12',
        subjectName: 'Principles of Programming Using C',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/22POP12_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/22POP12_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-1-pop-ia2',
        subjectCode: '22POP12',
        subjectName: 'Principles of Programming Using C',
        examType: 'IA-2',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/22POP12_IA2.pdf',
      },
      {
        id: 'pyq-1-pop-see',
        subjectCode: '22POP12',
        subjectName: 'Principles of Programming Using C',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/22POP12_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/22POP12_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-1-phy-ia1',
        subjectCode: '22PHY12',
        subjectName: 'Engineering Physics for CSE Stream',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/22PHY12_IA1.pdf',
      },
      {
        id: 'pyq-1-phy-see',
        subjectCode: '22PHY12',
        subjectName: 'Engineering Physics for CSE Stream',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/22PHY12_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/22PHY12_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-1-ele-ia1',
        subjectCode: '22ESC14',
        subjectName: 'Basic Electronics & Communication',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/22ESC14_IA1.pdf',
      },
      {
        id: 'pyq-1-ele-see',
        subjectCode: '22ESC14',
        subjectName: 'Basic Electronics & Communication',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/22ESC14_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/22ESC14_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-1-mat2-ia1',
        subjectCode: '22MATS21',
        subjectName: 'Mathematics for Computing-II',
        examType: 'IA-1',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/22MATS21_IA1.pdf',
      },
      {
        id: 'pyq-1-mat2-see',
        subjectCode: '22MATS21',
        subjectName: 'Mathematics for Computing-II',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/22MATS21_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/22MATS21_SEE_Scheme.pdf',
      },
    ],
  },
  2: {
    yearNumber: 2,
    yearTitle: '2nd Year B.E.',
    semesters: '3rd & 4th Semesters (Core Fundamentals)',
    scheme: '2022 NEP Autonomous Scheme',
    timetables: [
      {
        title: '3rd Semester Class & Laboratory Schedule',
        semesterType: 'Odd Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-3rd-sem-odd.pdf',
      },
      {
        title: '4th Semester Class & Laboratory Schedule',
        semesterType: 'Even Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-4th-sem-even.pdf',
      },
    ],
    syllabus: [
      {
        title: 'Second Year UG Syllabus (2026–27)',
        description:
          'Core ISE curriculum covering Data Structures, Analog/Digital Design, COA, OOP with Java, Operating Systems, and Design & Analysis of Algorithms.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20II%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Data Structures & OOP Lab Framework',
        description:
          'Structured laboratory manual, test case suites, and problem statements with Course Outcomes (CO1–CO5) mapping.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20II%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Course Outcomes & Program Articulation Matrix',
        description:
          'Direct and indirect attainment benchmarks, Bloom’s taxonomy levels, and VTU accreditation guidelines.',
        url: 'https://sdmcet.ac.in/downloads/co-po-articulation-matrix.pdf',
      },
    ],
    questionPapers: [
      {
        id: 'pyq-2-dsa-ia1',
        subjectCode: '21IS32',
        subjectName: 'Data Structures and Applications',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS32_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS32_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-2-dsa-ia2',
        subjectCode: '21IS32',
        subjectName: 'Data Structures and Applications',
        examType: 'IA-2',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS32_IA2.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS32_IA2_Scheme.pdf',
      },
      {
        id: 'pyq-2-dsa-see',
        subjectCode: '21IS32',
        subjectName: 'Data Structures and Applications',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS32_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS32_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-2-ade-ia1',
        subjectCode: '21IS33',
        subjectName: 'Analog and Digital Electronics',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS33_IA1.pdf',
      },
      {
        id: 'pyq-2-ade-see',
        subjectCode: '21IS33',
        subjectName: 'Analog and Digital Electronics',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS33_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS33_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-2-coa-ia1',
        subjectCode: '21IS34',
        subjectName: 'Computer Organization & Architecture',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS34_IA1.pdf',
      },
      {
        id: 'pyq-2-coa-see',
        subjectCode: '21IS34',
        subjectName: 'Computer Organization & Architecture',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS34_SEE.pdf',
      },
      {
        id: 'pyq-2-java-ia1',
        subjectCode: '21IS35',
        subjectName: 'Object Oriented Programming with Java',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS35_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS35_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-2-java-see',
        subjectCode: '21IS35',
        subjectName: 'Object Oriented Programming with Java',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS35_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS35_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-2-os-ia1',
        subjectCode: '21IS42',
        subjectName: 'Operating Systems',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS42_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS42_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-2-os-see',
        subjectCode: '21IS42',
        subjectName: 'Operating Systems',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS42_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS42_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-2-daa-ia1',
        subjectCode: '21IS43',
        subjectName: 'Design & Analysis of Algorithms',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS43_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS43_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-2-daa-see',
        subjectCode: '21IS43',
        subjectName: 'Design & Analysis of Algorithms',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS43_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS43_SEE_Scheme.pdf',
      },
    ],
  },
  3: {
    yearNumber: 3,
    yearTitle: '3rd Year B.E.',
    semesters: '5th & 6th Semesters (Advanced ISE & Electives)',
    scheme: '2022 NEP Autonomous Scheme',
    timetables: [
      {
        title: '5th Semester Class & Elective Timetable',
        semesterType: 'Odd Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-5th-sem-odd.pdf',
      },
      {
        title: '6th Semester Class & Project Schedule',
        semesterType: 'Even Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-6th-sem-even.pdf',
      },
    ],
    syllabus: [
      {
        title: 'Third Year UG Syllabus (2026–27)',
        description:
          'Advanced coursework in Automata & Compiler Design, Computer Networks, Software Engineering, DBMS, Machine Learning, and Cloud Computing.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20III%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Professional Elective Basket & Prerequisites Scheme',
        description:
          'Autonomous elective baskets across Data Science, Distributed Networks, Cyber Security, and Web/Mobile Architectures.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20III%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Mini-Project & Research Methodology Rubrics',
        description:
          'Evaluation guidelines, git commit benchmarks, documentation standards, and rubric assessment for 6th-semester mini-projects.',
        url: 'https://sdmcet.ac.in/downloads/mini-project-evaluation-rubrics.pdf',
      },
    ],
    questionPapers: [
      {
        id: 'pyq-3-atcd-ia1',
        subjectCode: '21IS51',
        subjectName: 'Automata Theory & Compiler Design',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS51_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS51_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-3-atcd-ia2',
        subjectCode: '21IS51',
        subjectName: 'Automata Theory & Compiler Design',
        examType: 'IA-2',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS51_IA2.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS51_IA2_Scheme.pdf',
      },
      {
        id: 'pyq-3-atcd-ia3',
        subjectCode: '21IS51',
        subjectName: 'Automata Theory & Compiler Design',
        examType: 'IA-3',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS51_IA3.pdf',
      },
      {
        id: 'pyq-3-atcd-see',
        subjectCode: '21IS51',
        subjectName: 'Automata Theory & Compiler Design',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS51_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS51_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-3-cn-ia1',
        subjectCode: '21IS52',
        subjectName: 'Computer Networks',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS52_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS52_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-3-cn-ia2',
        subjectCode: '21IS52',
        subjectName: 'Computer Networks',
        examType: 'IA-2',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS52_IA2.pdf',
      },
      {
        id: 'pyq-3-cn-see',
        subjectCode: '21IS52',
        subjectName: 'Computer Networks',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS52_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS52_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-3-se-ia1',
        subjectCode: '21IS53',
        subjectName: 'Software Engineering & Agile Methodology',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS53_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS53_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-3-se-see',
        subjectCode: '21IS53',
        subjectName: 'Software Engineering & Agile Methodology',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS53_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS53_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-3-dbms-ia1',
        subjectCode: '21IS54',
        subjectName: 'Database Management Systems',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS54_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS54_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-3-dbms-see',
        subjectCode: '21IS54',
        subjectName: 'Database Management Systems',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS54_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS54_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-3-ml-ia1',
        subjectCode: '21IS61',
        subjectName: 'Machine Learning',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS61_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS61_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-3-ml-ia2',
        subjectCode: '21IS61',
        subjectName: 'Machine Learning',
        examType: 'IA-2',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS61_IA2.pdf',
      },
      {
        id: 'pyq-3-ml-see',
        subjectCode: '21IS61',
        subjectName: 'Machine Learning',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS61_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS61_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-3-cloud-ia1',
        subjectCode: '21IS62',
        subjectName: 'Cloud Computing & DevOps',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS62_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS62_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-3-cloud-see',
        subjectCode: '21IS62',
        subjectName: 'Cloud Computing & DevOps',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS62_SEE.pdf',
      },
    ],
  },
  4: {
    yearNumber: 4,
    yearTitle: '4th Year B.E.',
    semesters: '7th & 8th Semesters (Capstone & AI)',
    scheme: '2022 Autonomous Scheme',
    timetables: [
      {
        title: '7th Semester Class & Project Phase-1 Schedule',
        semesterType: 'Odd Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-7th-sem-odd.pdf',
      },
      {
        title: '8th Semester Internship & Major Project Defense',
        semesterType: 'Even Semester',
        academicYear: '2024–25',
        url: 'https://sdmcet.ac.in/downloads/2024/ise/timetable-8th-sem-even.pdf',
      },
    ],
    syllabus: [
      {
        title: 'Fourth Year UG Syllabus (2026–27)',
        description:
          'Capstone curriculum spanning Artificial Intelligence & Deep Learning, Big Data Analytics, IoT Systems, Blockchain, and Cyber Forensics.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20IV%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Capstone Major Project Phase-1 & Phase-2 Manual',
        description:
          'Project synopsis guidelines, rubrics for viva-voce examination, IEEE paper publication requirements, and patent registration protocol.',
        url: 'https://sdmcet.ac.in/downloads/2026/ise/ISE%20IV%20Year%20Syllabus%202026-27.pdf',
      },
      {
        title: 'Industry Internship Evaluation Protocol',
        description:
          'Guidelines for on-site engineering internships, weekly diary logging, and company supervisor rubric scoring.',
        url: 'https://sdmcet.ac.in/downloads/internship-evaluation-protocol.pdf',
      },
    ],
    questionPapers: [
      {
        id: 'pyq-4-ai-ia1',
        subjectCode: '21IS71',
        subjectName: 'Artificial Intelligence & Deep Learning',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS71_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS71_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-4-ai-ia2',
        subjectCode: '21IS71',
        subjectName: 'Artificial Intelligence & Deep Learning',
        examType: 'IA-2',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS71_IA2.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS71_IA2_Scheme.pdf',
      },
      {
        id: 'pyq-4-ai-see',
        subjectCode: '21IS71',
        subjectName: 'Artificial Intelligence & Deep Learning',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS71_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS71_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-4-bd-ia1',
        subjectCode: '21IS72',
        subjectName: 'Big Data Analytics',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS72_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS72_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-4-bd-see',
        subjectCode: '21IS72',
        subjectName: 'Big Data Analytics',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS72_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS72_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-4-iot-ia1',
        subjectCode: '21IS73',
        subjectName: 'Internet of Things (IoT) Systems',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS73_IA1.pdf',
      },
      {
        id: 'pyq-4-iot-see',
        subjectCode: '21IS73',
        subjectName: 'Internet of Things (IoT) Systems',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS73_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS73_SEE_Scheme.pdf',
      },
      {
        id: 'pyq-4-bc-ia1',
        subjectCode: '21IS74',
        subjectName: 'Blockchain Technology & Cryptography',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS74_IA1.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2024/21IS74_IA1_Scheme.pdf',
      },
      {
        id: 'pyq-4-bc-see',
        subjectCode: '21IS74',
        subjectName: 'Blockchain Technology & Cryptography',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS74_SEE.pdf',
      },
      {
        id: 'pyq-4-cf-ia1',
        subjectCode: '21IS81',
        subjectName: 'Cyber Forensics & Information Assurance',
        examType: 'IA-1',
        academicYear: '2024–25',
        fileUrl: 'https://sdmcet.ac.in/pyq/2024/21IS81_IA1.pdf',
      },
      {
        id: 'pyq-4-cf-see',
        subjectCode: '21IS81',
        subjectName: 'Cyber Forensics & Information Assurance',
        examType: 'SEE',
        academicYear: '2023–24',
        fileUrl: 'https://sdmcet.ac.in/pyq/2023/21IS81_SEE.pdf',
        solutionKeyUrl: 'https://sdmcet.ac.in/pyq/2023/21IS81_SEE_Scheme.pdf',
      },
    ],
  },
};

export interface CalendarEventItem {
  id: string;
  title: string;
  semester: string;
  academicYear: string;
  dateRange: string;
  fileUrl: string;
  category: 'Commencement' | 'Internal Assessment' | 'Semester End Exam' | 'Events';
}

export const ACADEMIC_CALENDAR_EVENTS: CalendarEventItem[] = [
  {
    id: 'cal-odd-2024',
    title: 'Academic Calendar of Events — Odd Semester 2024–25',
    semester: 'Odd Semesters (3rd, 5th, 7th Sem B.E.)',
    academicYear: '2024–25',
    dateRange: 'Sept 2024 – Jan 2025',
    fileUrl: 'https://sdmcet.ac.in/downloads/academic-calendar-odd-2024-25.pdf',
    category: 'Commencement',
  },
  {
    id: 'cal-even-2024',
    title: 'Academic Calendar of Events — Even Semester 2024–25',
    semester: 'Even Semesters (4th, 6th, 8th Sem B.E.)',
    academicYear: '2024–25',
    dateRange: 'Feb 2025 – June 2025',
    fileUrl: 'https://sdmcet.ac.in/downloads/academic-calendar-even-2024-25.pdf',
    category: 'Semester End Exam',
  },
  {
    id: 'cal-ia-schedule',
    title: 'Continuous Internal Evaluation (CIE / IA) Window Schedule',
    semester: 'All Semesters (UG ISE)',
    academicYear: '2024–25',
    dateRange: 'IA-1 (Week 5), IA-2 (Week 10), IA-3 (Week 14)',
    fileUrl: 'https://sdmcet.ac.in/downloads/ia-schedule-2024-25.pdf',
    category: 'Internal Assessment',
  },
  {
    id: 'cal-sports-cult',
    title: 'Insignia & Department Technical Symposium "TechnoVision 2025"',
    semester: 'Department-wide Student Activity',
    academicYear: '2024–25',
    dateRange: 'March 2025',
    fileUrl: 'https://sdmcet.ac.in/downloads/technovision-2025-circular.pdf',
    category: 'Events',
  },
];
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
