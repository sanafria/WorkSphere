/**
 * Faculty LinkedIn-Style Career Timeline Service
 * Supports:
 * - Multi-role grouped Experience timeline (matching LinkedIn institution grouping & duration math)
 * - Education history & Skills with interactive peer endorsements
 * - Auto-syncing faculty.experience_years, faculty.designation, and faculty.joining_date
 * - Seamless PostgreSQL persistence + resilient in-memory fallback seeded across all faculty
 */

const db = require('../config/db');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthYear(month, year) {
  if (!year) return '';
  const m = parseInt(month, 10);
  if (m >= 1 && m <= 12) return `${MONTH_NAMES[m - 1]} ${year}`;
  return String(year);
}

function getCurrentMonthYear() {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

function toMonthIndex(month, year, isEnd = false) {
  const y = parseInt(year, 10);
  if (!y) return null;
  const m = parseInt(month, 10);
  const cleanM = (m >= 1 && m <= 12) ? m : (isEnd ? 12 : 1);
  return y * 12 + (cleanM - 1);
}

function formatDurationMonths(totalMonths) {
  const months = Math.max(1, Math.round(totalMonths || 1));
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  const parts = [];
  if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'yr' : 'yrs'}`);
  if (rem > 0) parts.push(`${rem} ${rem === 1 ? 'mo' : 'mos'}`);
  return parts.join(' ');
}

function calcEntryDurationMonths(exp) {
  const cur = getCurrentMonthYear();
  const sIdx = toMonthIndex(exp.start_month || 1, exp.start_year, false);
  const eIdx = exp.is_current || !exp.end_year
    ? toMonthIndex(cur.month, cur.year, true)
    : toMonthIndex(exp.end_month || 12, exp.end_year, true);
  if (sIdx === null || eIdx === null) return 0;
  return Math.max(1, (eIdx - sIdx) + 1);
}

function calcMergedMonths(experiences = []) {
  const cur = getCurrentMonthYear();
  const intervals = experiences
    .map(e => {
      const s = toMonthIndex(e.start_month || 1, e.start_year, false);
      const end = (e.is_current || !e.end_year)
        ? toMonthIndex(cur.month, cur.year, true)
        : toMonthIndex(e.end_month || 12, e.end_year, true);
      if (s === null || end === null || end < s) return null;
      return [s, end];
    })
    .filter(Boolean)
    .sort((a, b) => a[0] - b[0]);

  if (intervals.length === 0) return 0;
  const merged = [intervals[0]];
  for (let i = 1; i < intervals.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = intervals[i];
    if (curr[0] <= prev[1] + 1) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }
  return merged.reduce((sum, [s, e]) => sum + ((e - s) + 1), 0);
}

// Seeded LinkedIn-accurate timelines across all SDMCET ISE faculty + demo aliases
const SEEDED_TIMELINES = {
  ISDT15: {
    headline: 'Professor & HOD at SDMCET',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'indigo',
    about: 'Head of the Department of Information Science & Engineering at SDM College of Engineering & Technology (SDMCET), Dharwad. Research interests include Image Processing, Computer Vision, Algorithms, and Project Management.',
    experiences: [
      {
        exp_id: 1501,
        title: 'Professor & Head of Department (ISE)',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2021,
        is_current: true,
        description: 'Leading academic governance, BoS/BoE curriculum modernization, NBA/NAAC quality initiatives, and undergraduate/postgraduate research in ISE.',
        skills: ['Academic Leadership', 'Curriculum Design', 'Image Processing', 'Project Management']
      },
      {
        exp_id: 1502,
        title: 'Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 4,
        start_year: 2010,
        is_current: true,
        description: 'Professor in Computer & Information Science Engineering; mentoring Ph.D. scholars and teaching core courses including Project Management & Entrepreneurship and Principles of C Programming.',
        skills: ['University Teaching', 'Research Guidance', 'Algorithms', 'C Programming']
      }
    ],
    education: [
      {
        edu_id: 1511,
        institution: 'Gulbarga University',
        degree: 'Doctor of Philosophy (Ph.D.)',
        field_of_study: 'Computer Science',
        start_year: 2005,
        end_year: 2008,
        description: 'Doctoral research in Digital Image Processing and Pattern Recognition.'
      },
      {
        edu_id: 1512,
        institution: 'Birla Institute of Technology',
        degree: 'Master of Science (MS)',
        field_of_study: 'Computer Science',
        start_year: 1998,
        end_year: 1999,
        description: ''
      }
    ],
    skills: [
      { skill_id: 1521, skill_name: 'Academic Leadership', endorsements: 14, endorsed_by: [] },
      { skill_id: 1522, skill_name: 'Image Processing', endorsements: 18, endorsed_by: [] },
      { skill_id: 1523, skill_name: 'University Teaching', endorsements: 21, endorsed_by: [] },
      { skill_id: 1524, skill_name: 'Research', endorsements: 16, endorsed_by: [] },
      { skill_id: 1525, skill_name: 'Project Management', endorsements: 12, endorsed_by: [] }
    ]
  },

  ISDT09: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'emerald',
    about: 'Senior faculty in Information Science & Engineering at SDMCET Dharwad with over two decades of teaching, Software Engineering instruction, Data Structures mentoring, and international conference reviewing.',
    experiences: [
      {
        exp_id: 901,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'DHARWAD',
        work_mode: 'On-site',
        start_month: 11,
        start_year: 2026,
        is_current: true,
        description: 'Course instructor for Core ISE Software Engineering & Automata Theory courses.',
        skills: ['University Teaching', 'Software Engineering']
      },
      {
        exp_id: 902,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'SDMCET Dharwad',
        work_mode: 'On-site',
        start_month: 3,
        start_year: 2005,
        is_current: true,
        description: 'Reviewer and Technical Committee Member at International Conference, Department of Computer Science, Banaras Hindu University, Varanasi, India.',
        skills: ['Research', 'Programming', 'Software Engineering', 'Peer Review', 'Mentoring', 'Data Structures']
      },
      {
        exp_id: 903,
        title: 'Assistant Professor, Information Science and Engineering',
        organization: 'Research group',
        employment_type: 'Academic',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 1,
        start_year: 2011,
        end_month: 12,
        end_year: 2013,
        is_current: false,
        description: 'Collaborative departmental research group focusing on Software Quality, Formal Languages, and Computing Education.',
        skills: ['Research', 'Programming']
      }
    ],
    education: [
      {
        edu_id: 911,
        institution: 'Visvesvaraya Technological University',
        degree: 'Ph.D.',
        field_of_study: 'Computer Science and Engineering',
        start_year: 2014,
        end_year: 2020,
        description: ''
      },
      {
        edu_id: 912,
        institution: 'Karnataka University / VTU',
        degree: 'B.E., M.Tech',
        field_of_study: 'Computer Science & Engineering',
        start_year: 1998,
        end_year: 2004,
        description: ''
      }
    ],
    skills: [
      { skill_id: 921, skill_name: 'Research', endorsements: 19, endorsed_by: [] },
      { skill_id: 922, skill_name: 'Programming', endorsements: 15, endorsed_by: [] },
      { skill_id: 923, skill_name: 'Software Engineering', endorsements: 17, endorsed_by: [] },
      { skill_id: 924, skill_name: 'Finite Automata', endorsements: 11, endorsed_by: [] }
    ]
  },

  ISDT24: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'teal',
    about: 'Faculty member in the Department of Information Science & Engineering specializing in Artificial Intelligence, Cloud Computing, Computer Networks, and Database Management Systems.',
    experiences: [
      {
        exp_id: 2401,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 9,
        start_year: 2007,
        is_current: true,
        description: 'Teaching undergraduate courses in Computer Networks, Cloud Computing, Database Management Systems, and AI; guiding student major projects and mentoring cohorts.',
        skills: ['University Teaching', 'Artificial Intelligence', 'Cloud Computing', 'Computer Networks']
      }
    ],
    education: [
      {
        edu_id: 2411,
        institution: 'Visvesvaraya Technological University',
        degree: 'Doctor of Philosophy - PhD',
        field_of_study: 'Computer and Information Sciences and Support Services',
        start_year: 2015,
        end_year: 2022,
        description: ''
      },
      {
        edu_id: 2412,
        institution: 'SDM College of Engg & Tech, Dharwad',
        degree: 'B.E., M.Tech',
        field_of_study: 'Computer Science & Engineering',
        start_year: 2000,
        end_year: 2007,
        description: ''
      }
    ],
    skills: [
      { skill_id: 2421, skill_name: 'University Teaching', endorsements: 22, endorsed_by: [] },
      { skill_id: 2422, skill_name: 'Artificial Intelligence', endorsements: 16, endorsed_by: [] },
      { skill_id: 2423, skill_name: 'Cloud Computing', endorsements: 13, endorsed_by: [] },
      { skill_id: 2424, skill_name: 'Database Management Systems', endorsements: 14, endorsed_by: [] }
    ]
  },

  ISDT16: {
    headline: 'Assistant Professor & Mentoring / Placement Coordinator at SDMCET',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'amber',
    about: 'Information Science & Engineering faculty and Departmental Mentoring & Training/Placement Coordinator with 26+ years of academic and computing instruction experience.',
    experiences: [
      {
        exp_id: 1601,
        title: 'Department Mentoring & Placement Coordinator',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 6,
        start_year: 2018,
        is_current: true,
        description: 'Coordinating departmental student mentoring allocations, career readiness programs, and placement drives for ISE.',
        skills: ['Student Mentoring', 'Placement Coordination', 'Academic Advising']
      },
      {
        exp_id: 1602,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2000,
        is_current: true,
        description: 'Teaching Object-Oriented Programming in Java, Operating Systems, and Soft Skills & Aptitude.',
        skills: ['Java Programming', 'University Teaching', 'Soft Skills']
      }
    ],
    education: [
      { edu_id: 1611, institution: 'Karnatak University / VTU', degree: 'Ph.D.', field_of_study: 'Computer Applications / ISE', start_year: 2012, end_year: 2019, description: '' },
      { edu_id: 1612, institution: 'Karnatak University', degree: 'MCA', field_of_study: 'Computer Applications', start_year: 1996, end_year: 1999, description: '' }
    ],
    skills: [
      { skill_id: 1621, skill_name: 'Student Mentoring', endorsements: 20, endorsed_by: [] },
      { skill_id: 1622, skill_name: 'Java Programming', endorsements: 15, endorsed_by: [] },
      { skill_id: 1623, skill_name: 'Placement Coordination', endorsements: 14, endorsed_by: [] }
    ]
  },

  ISDT17: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'teal',
    about: 'Senior Assistant Professor in the Department of Information Science & Engineering instructing Research Methodology, Agile Methodologies, Scientific Foundations of Health, and Database Laboratories.',
    experiences: [
      {
        exp_id: 1701,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2006,
        is_current: true,
        description: 'Faculty member teaching Research Methodology, Agile Methodologies, and Database Management Laboratory.',
        skills: ['Research Methodology', 'Agile Methodologies', 'DBMS', 'University Teaching']
      }
    ],
    education: [
      { edu_id: 1711, institution: 'Visvesvaraya Technological University', degree: 'B.E., M.Tech', field_of_study: 'Computer Science & Engineering', start_year: 1999, end_year: 2006, description: '' }
    ],
    skills: [
      { skill_id: 1721, skill_name: 'Research Methodology', endorsements: 15, endorsed_by: [] },
      { skill_id: 1722, skill_name: 'Agile Methodologies', endorsements: 13, endorsed_by: [] },
      { skill_id: 1723, skill_name: 'University Teaching', endorsements: 17, endorsed_by: [] }
    ]
  },

  ISDT28: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'violet',
    about: 'Assistant Professor of ISE with focus on Java Programming, Database Systems, and Web Technologies.',
    experiences: [
      {
        exp_id: 2801,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2008,
        is_current: true,
        description: 'Instructing Database Management Systems, Java, and lab practicals for B.E. ISE students.',
        skills: ['Java', 'DBMS', 'University Teaching', 'Research']
      }
    ],
    education: [
      { edu_id: 2811, institution: 'Visvesvaraya Technological University', degree: 'Ph.D.', field_of_study: 'Computer Science & Engineering', start_year: 2015, end_year: 2021, description: '' },
      { edu_id: 2812, institution: 'VTU Belagavi', degree: 'B.E., M.Tech', field_of_study: 'Computer Science & Engineering', start_year: 2002, end_year: 2008, description: '' }
    ],
    skills: [
      { skill_id: 2821, skill_name: 'Database Management Systems', endorsements: 14, endorsed_by: [] },
      { skill_id: 2822, skill_name: 'Java', endorsements: 12, endorsed_by: [] },
      { skill_id: 2823, skill_name: 'University Teaching', endorsements: 16, endorsed_by: [] }
    ]
  },

  ISDT31: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'rose',
    about: 'Senior Assistant Professor in ISE at SDMCET Dharwad focusing on Cyber Security, Networking, Edge Computing, and Supply Chain Systems.',
    experiences: [
      {
        exp_id: 3101,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 7,
        start_year: 2005,
        is_current: true,
        description: 'Delivering Cyber Security & Cryptography, Edge Computing, and Computer Logic courses; guiding Major Projects.',
        skills: ['Cyber Security', 'Cryptography', 'Edge Computing', 'University Teaching']
      }
    ],
    education: [
      { edu_id: 3111, institution: 'Visvesvaraya Technological University', degree: 'Ph.D.', field_of_study: 'Computer Science & Engineering', start_year: 2014, end_year: 2020, description: '' },
      { edu_id: 3112, institution: 'VTU Belagavi', degree: 'B.E., M.Tech', field_of_study: 'CSE', start_year: 1999, end_year: 2005, description: '' }
    ],
    skills: [
      { skill_id: 3121, skill_name: 'Cyber Security', endorsements: 17, endorsed_by: [] },
      { skill_id: 3122, skill_name: 'Edge Computing', endorsements: 12, endorsed_by: [] },
      { skill_id: 3123, skill_name: 'University Teaching', endorsements: 18, endorsed_by: [] }
    ]
  },

  ISDT32: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'sky',
    about: 'Information Science & Engineering faculty focusing on Logic Design, Data Structures, Java Programming, and Research Methodology.',
    experiences: [
      {
        exp_id: 3201,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2010,
        is_current: true,
        description: 'Teaching Logic Design & Computer Organization, Object-Oriented Java, and Research Methodology & IPR.',
        skills: ['Computer Architecture', 'Java', 'Data Structures', 'Research Methodology']
      }
    ],
    education: [
      { edu_id: 3211, institution: 'Visvesvaraya Technological University', degree: 'B.E., M.Tech', field_of_study: 'Computer Science & Engineering', start_year: 2004, end_year: 2010, description: '' }
    ],
    skills: [
      { skill_id: 3221, skill_name: 'Data Structures', endorsements: 13, endorsed_by: [] },
      { skill_id: 3222, skill_name: 'Computer Architecture', endorsements: 11, endorsed_by: [] },
      { skill_id: 3223, skill_name: 'Java', endorsements: 12, endorsed_by: [] }
    ]
  },

  ISDT33: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'emerald',
    about: 'Ph.D. in CSE teaching Algorithmic Data Structures, Web Technologies, and Advanced Database Systems at SDMCET Dharwad.',
    experiences: [
      {
        exp_id: 3301,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2012,
        is_current: true,
        description: 'Faculty instructor for Data Structures and Applications, Data Structures Lab, and Web Programming.',
        skills: ['Data Structures', 'Algorithms', 'Web Programming', 'Research']
      }
    ],
    education: [
      { edu_id: 3311, institution: 'Visvesvaraya Technological University', degree: 'Ph.D.', field_of_study: 'Computer Science & Engineering', start_year: 2016, end_year: 2022, description: '' }
    ],
    skills: [
      { skill_id: 3321, skill_name: 'Data Structures', endorsements: 15, endorsed_by: [] },
      { skill_id: 3322, skill_name: 'Algorithms', endorsements: 14, endorsed_by: [] },
      { skill_id: 3323, skill_name: 'Web Programming', endorsements: 11, endorsed_by: [] }
    ]
  },

  ISDT34: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'indigo',
    about: 'Doctorate in CSE focusing on Cyber Security, Web Application Engineering, and AI Applications at SDMCET Dharwad.',
    experiences: [
      {
        exp_id: 3401,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2013,
        is_current: true,
        description: 'Teaching Cyber Security & Cryptography, Introduction to Web Programming, and AI Applications.',
        skills: ['Cyber Security', 'Web Development', 'Artificial Intelligence']
      }
    ],
    education: [
      { edu_id: 3411, institution: 'Visvesvaraya Technological University', degree: 'Ph.D.', field_of_study: 'Computer Science & Engineering', start_year: 2016, end_year: 2023, description: '' }
    ],
    skills: [
      { skill_id: 3421, skill_name: 'Cyber Security', endorsements: 14, endorsed_by: [] },
      { skill_id: 3422, skill_name: 'Web Development', endorsements: 12, endorsed_by: [] },
      { skill_id: 3423, skill_name: 'Artificial Intelligence', endorsements: 13, endorsed_by: [] }
    ]
  },

  ISDT37: {
    headline: 'Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'teal',
    about: 'Professor in Information Science & Engineering specializing in Machine Learning, Data Science, Cloud Infrastructure, and Human-Computer Interaction.',
    experiences: [
      {
        exp_id: 3701,
        title: 'Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 6,
        start_year: 2016,
        is_current: true,
        description: 'Professor of ISE teaching Machine Learning, Cloud Computing, and leading UG Major Research Projects.',
        skills: ['Machine Learning', 'Cloud Computing', 'Deep Learning', 'Research']
      },
      {
        exp_id: 3702,
        title: 'Associate Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2008,
        end_month: 5,
        end_year: 2016,
        is_current: false,
        description: 'Taught distributed systems, wireless sensor networks, and supervised post-graduate theses.',
        skills: ['Distributed Systems', 'Wireless Networks']
      }
    ],
    education: [
      { edu_id: 3711, institution: 'Visvesvaraya Technological University', degree: 'Ph.D.', field_of_study: 'Computer Science & Engineering', start_year: 2008, end_year: 2013, description: '' }
    ],
    skills: [
      { skill_id: 3721, skill_name: 'Machine Learning', endorsements: 21, endorsed_by: [] },
      { skill_id: 3722, skill_name: 'Cloud Computing', endorsements: 16, endorsed_by: [] },
      { skill_id: 3723, skill_name: 'Research', endorsements: 19, endorsed_by: [] }
    ]
  },

  ISDT42: {
    headline: 'Assistant Professor at SDM College of Engg & Tech, Dharwad',
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'amber',
    about: 'Assistant Professor in Information Science & Engineering teaching Database Management Systems, Automata, Digital Circuits, and Programming Labs.',
    experiences: [
      {
        exp_id: 4201,
        title: 'Assistant Professor',
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: 8,
        start_year: 2022,
        is_current: true,
        description: 'Teaching DBMS, Finite Automata & Formal Languages, Digital Circuits Lab, and Minor Projects.',
        skills: ['DBMS', 'Digital Circuits', 'University Teaching']
      }
    ],
    education: [
      { edu_id: 4211, institution: 'Visvesvaraya Technological University', degree: 'B.E., M.Tech', field_of_study: 'Computer Science & Engineering', start_year: 2016, end_year: 2022, description: '' }
    ],
    skills: [
      { skill_id: 4221, skill_name: 'Database Management Systems', endorsements: 9, endorsed_by: [] },
      { skill_id: 4222, skill_name: 'Digital Circuits', endorsements: 8, endorsed_by: [] },
      { skill_id: 4223, skill_name: 'Python / C Programming', endorsements: 10, endorsed_by: [] }
    ]
  }
};

// Map demo aliases transparently so offline demo logins match rich faculty records
const FACULTY_ALIAS_MAP = {
  'FAC-01': 'ISDT24',
  'FAC-02': 'ISDT32',
  'FAC-03': 'ISDT28',
  HOD: 'ISDT15',
  'HOD-01': 'ISDT15',
  'HOD-ISE': 'ISDT15',
  'HOD@SDMCET.AC.IN': 'ISDT15',
  'JDPUJARI@SDMCET.AC.IN': 'ISDT15'
};

function resolveCanonicalFacultyKey(rawId) {
  const upper = String(rawId || '').trim().toUpperCase();
  return FACULTY_ALIAS_MAP[upper] || upper;
}

// In-memory store initialized from SEEDED_TIMELINES for offline resilience & instant mutation tracking
const memoryTimelines = {};
let nextMemId = 90000;

function buildFallbackTimelineFromMeta(facId, meta = {}) {
  const canonical = resolveCanonicalFacultyKey(facId);
  if (SEEDED_TIMELINES[canonical]) {
    return JSON.parse(JSON.stringify(SEEDED_TIMELINES[canonical]));
  }

  const nowYear = getCurrentMonthYear().year;
  const expYears = parseInt(meta.experience_years, 10) || 5;
  const startYear = Math.max(1985, nowYear - expYears);
  let startMonth = 8;
  if (meta.joining_date) {
    const m1 = String(meta.joining_date).match(/^(\d{4})[-/](\d{1,2})/);
    const m2 = String(meta.joining_date).match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m1) startMonth = Math.min(12, Math.max(1, parseInt(m1[2], 10)));
    else if (m2) startMonth = Math.min(12, Math.max(1, parseInt(m2[2], 10)));
  }

  const desig = meta.designation || 'Assistant Professor';
  const qual = meta.qualification || 'M.Tech / Ph.D';
  const dept = meta.department || 'Information Science & Engineering';

  return {
    headline: `${desig} at SDM College of Engg & Tech, Dharwad`,
    location: 'Dharwad, Karnataka, India',
    cover_theme: 'emerald',
    about: `Faculty member in the Department of ${dept} at SDM College of Engineering & Technology, Dharwad.`,
    experiences: [
      {
        exp_id: ++nextMemId,
        title: desig,
        organization: 'SDM College of Engg & Tech, Dharwad',
        employment_type: 'Full-time',
        location: 'Dharwad, Karnataka, India',
        work_mode: 'On-site',
        start_month: startMonth,
        start_year: startYear,
        is_current: true,
        description: `${desig} in ${dept}.`,
        skills: ['University Teaching', 'Mentoring', 'Research']
      }
    ],
    education: [
      {
        edu_id: ++nextMemId,
        institution: 'Visvesvaraya Technological University',
        degree: qual,
        field_of_study: dept,
        start_year: Math.max(1980, startYear - 4),
        end_year: startYear,
        description: ''
      }
    ],
    skills: [
      { skill_id: ++nextMemId, skill_name: 'University Teaching', endorsements: 5, endorsed_by: [] },
      { skill_id: ++nextMemId, skill_name: 'Research', endorsements: 4, endorsed_by: [] }
    ]
  };
}

function getOrCreateMemoryTimeline(facultyId, meta = {}) {
  const key = resolveCanonicalFacultyKey(facultyId);
  if (!memoryTimelines[key]) {
    memoryTimelines[key] = buildFallbackTimelineFromMeta(key, meta);
  }
  return memoryTimelines[key];
}

function decorateExperiences(experiences = []) {
  const sorted = [...experiences].sort((a, b) => {
    if (Boolean(a.is_current) !== Boolean(b.is_current)) return a.is_current ? -1 : 1;
    const sA = toMonthIndex(a.start_month || 1, a.start_year, false) || 0;
    const sB = toMonthIndex(b.start_month || 1, b.start_year, false) || 0;
    return sB - sA;
  });

  return sorted.map(e => {
    const startLabel = formatMonthYear(e.start_month, e.start_year);
    const endLabel = e.is_current || !e.end_year ? 'Present' : formatMonthYear(e.end_month, e.end_year);
    const months = calcEntryDurationMonths(e);
    return {
      ...e,
      skills: Array.isArray(e.skills) ? e.skills : [],
      date_range_label: `${startLabel} - ${endLabel}`,
      duration_label: formatDurationMonths(months),
      duration_months: months
    };
  });
}

function groupExperiencesByInstitution(decorated = []) {
  const groups = [];
  const map = new Map();

  for (const exp of decorated) {
    const orgNorm = String(exp.organization || 'SDMCET').trim();
    const orgKey = orgNorm.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    // Treat Research group / small standalone fellowships separately from main institution unless exact match
    if (!map.has(orgKey)) {
      const grp = {
        organization: orgNorm,
        roles: [],
        total_months: 0,
        total_duration_label: '',
        is_grouped: false
      };
      map.set(orgKey, grp);
      groups.push(grp);
    }
    map.get(orgKey).roles.push(exp);
  }

  for (const grp of groups) {
    grp.is_grouped = grp.roles.length > 1;
    grp.total_months = calcMergedMonths(grp.roles);
    grp.total_duration_label = formatDurationMonths(grp.total_months);
  }
  return groups;
}

/**
 * Resolve true DB faculty_id + meta from faculty_id / email / alias
 */
async function resolveFacultyRecord(rawId) {
  if (!rawId) return null;
  const trimmed = String(rawId).trim();
  const canonical = resolveCanonicalFacultyKey(trimmed);
  try {
    const res = await db.query(
      `SELECT faculty_id, user_id, name, email, phone, dob, joining_date, department,
              designation, qualification, experience_years, headline, about, location, cover_theme
       FROM faculty
       WHERE UPPER(faculty_id) = UPPER($1) OR UPPER(faculty_id) = UPPER($2) OR LOWER(email) = LOWER($1) OR name ILIKE $3
       LIMIT 1`,
      [trimmed, canonical, `%${trimmed}%`]
    );
    if (res.rows.length > 0) return res.rows[0];
  } catch (_) {}
  return { faculty_id: canonical, designation: 'Assistant Professor', qualification: 'M.Tech / Ph.D', experience_years: 5 };
}

/**
 * Seed initial DB rows for a faculty member if faculty_experiences & faculty_education are completely empty
 */
async function ensureDbTimelineSeeded(facultyRecord) {
  if (!facultyRecord || !facultyRecord.faculty_id) return;
  const fid = facultyRecord.faculty_id;
  try {
    const countRes = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM faculty_experiences WHERE faculty_id = $1) AS exp_count,
         (SELECT COUNT(*)::int FROM faculty_education WHERE faculty_id = $1) AS edu_count,
         (SELECT COUNT(*)::int FROM faculty_skills WHERE faculty_id = $1) AS skill_count`,
      [fid]
    );
    const counts = countRes.rows[0] || { exp_count: 0, edu_count: 0, skill_count: 0 };
    if (counts.exp_count > 0 || counts.edu_count > 0 || counts.skill_count > 0) return;

    const seed = buildFallbackTimelineFromMeta(fid, facultyRecord);

    if (!facultyRecord.headline && seed.headline) {
      await db.query(
        `UPDATE faculty
         SET headline = COALESCE(headline, $1),
             about = COALESCE(about, $2),
             location = COALESCE(location, $3),
             cover_theme = COALESCE(cover_theme, $4)
         WHERE faculty_id = $5`,
        [seed.headline, seed.about, seed.location, seed.cover_theme, fid]
      );
    }

    for (const exp of seed.experiences) {
      await db.query(
        `INSERT INTO faculty_experiences
          (faculty_id, title, organization, employment_type, location, work_mode, start_month, start_year, end_month, end_year, is_current, description, skills)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)`,
        [
          fid, exp.title, exp.organization, exp.employment_type || 'Full-time',
          exp.location || null, exp.work_mode || null,
          exp.start_month || null, exp.start_year,
          exp.end_month || null, exp.end_year || null,
          Boolean(exp.is_current), exp.description || null, JSON.stringify(exp.skills || [])
        ]
      );
    }

    for (const edu of seed.education) {
      await db.query(
        `INSERT INTO faculty_education (faculty_id, institution, degree, field_of_study, start_year, end_year, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [fid, edu.institution, edu.degree, edu.field_of_study || null, edu.start_year || null, edu.end_year || null, edu.description || null]
      );
    }

    for (const sk of seed.skills) {
      await db.query(
        `INSERT INTO faculty_skills (faculty_id, skill_name, endorsements, endorsed_by)
         VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT (faculty_id, skill_name) DO NOTHING`,
        [fid, sk.skill_name, sk.endorsements || 0, JSON.stringify(sk.endorsed_by || [])]
      );
    }
  } catch (_) {}
}

/**
 * Auto-Sync Feature #2: Recalculate faculty.experience_years, faculty.designation, and joining_date
 */
async function syncFacultyCareerSummary(facultyId) {
  const key = resolveCanonicalFacultyKey(facultyId);
  try {
    const expRes = await db.query(
      `SELECT * FROM faculty_experiences WHERE faculty_id = $1`,
      [facultyId]
    );
    const rows = expRes.rows || [];
    if (rows.length > 0) {
      const totalMonths = calcMergedMonths(rows);
      const calcYears = Math.max(0, Math.floor(totalMonths / 12));
      const activePrimary = [...rows]
        .filter(r => r.is_current)
        .sort((a, b) => {
          const aScore = /research group/i.test(a.organization || '') ? 0 : 1;
          const bScore = /research group/i.test(b.organization || '') ? 0 : 1;
          if (aScore !== bScore) return bScore - aScore;
          return (toMonthIndex(b.start_month || 1, b.start_year) || 0) - (toMonthIndex(a.start_month || 1, a.start_year) || 0);
        })[0];

      const sdmRoles = rows
        .filter(r => /sdm|sdmcet/i.test(r.organization || ''))
        .sort((a, b) => (toMonthIndex(a.start_month || 1, a.start_year) || 0) - (toMonthIndex(b.start_month || 1, b.start_year) || 0));
      const earliestSdm = sdmRoles[0];
      const joiningStr = earliestSdm ? formatMonthYear(earliestSdm.start_month, earliestSdm.start_year) : null;

      await db.query(
        `UPDATE faculty
         SET experience_years = $1,
             designation = COALESCE($2, designation),
             joining_date = COALESCE($3, joining_date)
         WHERE faculty_id = $4`,
        [calcYears, activePrimary ? activePrimary.title : null, joiningStr, facultyId]
      );
    }
  } catch (_) {
    // Sync in-memory store
    const mem = memoryTimelines[key];
    if (mem && mem.experiences && mem.experiences.length > 0) {
      mem.synced_experience_years = Math.floor(calcMergedMonths(mem.experiences) / 12);
    }
  }
}

/**
 * Retrieve complete LinkedIn-style timeline payload for any faculty member
 */
async function getFacultyTimeline(facultyId, meta = {}, viewerIdentifier = null) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);

  try {
    if (facRecord && facRecord.user_id) {
      await ensureDbTimelineSeeded(facRecord);
    }
    const [expRes, eduRes, skillRes, facRowRes] = await Promise.all([
      db.query(`SELECT * FROM faculty_experiences WHERE faculty_id = $1 ORDER BY is_current DESC, start_year DESC, COALESCE(start_month, 1) DESC`, [fid]),
      db.query(`SELECT * FROM faculty_education WHERE faculty_id = $1 ORDER BY COALESCE(end_year, start_year, 0) DESC, edu_id ASC`, [fid]),
      db.query(`SELECT * FROM faculty_skills WHERE faculty_id = $1 ORDER BY endorsements DESC, skill_name ASC`, [fid]),
      db.query(`SELECT headline, about, location, cover_theme, designation, experience_years, joining_date FROM faculty WHERE faculty_id = $1 LIMIT 1`, [fid])
    ]);

    if (expRes.rows.length > 0 || eduRes.rows.length > 0 || skillRes.rows.length > 0) {
      const fMeta = facRowRes.rows[0] || facRecord || meta;
      const decorated = decorateExperiences(expRes.rows);
      const totalMonths = calcMergedMonths(expRes.rows);
      const viewerStr = viewerIdentifier ? String(viewerIdentifier) : '';

      return {
        faculty_id: fid,
        headline: fMeta.headline || `${fMeta.designation || 'Faculty'} at SDM College of Engg & Tech, Dharwad`,
        about: fMeta.about || '',
        location: fMeta.location || 'Dharwad, Karnataka, India',
        cover_theme: fMeta.cover_theme || 'emerald',
        total_experience_months: totalMonths,
        total_experience_label: totalMonths > 0 ? formatDurationMonths(totalMonths) : `${fMeta.experience_years || 0} yrs`,
        experiences: decorated,
        grouped_experiences: groupExperiencesByInstitution(decorated),
        education: eduRes.rows,
        skills: skillRes.rows.map(s => {
          const endorsedBy = Array.isArray(s.endorsed_by) ? s.endorsed_by : [];
          return {
            ...s,
            endorsed_by: endorsedBy,
            viewer_endorsed: viewerStr ? endorsedBy.includes(viewerStr) : false
          };
        })
      };
    }
  } catch (err) {
    // Offline fallback cleanly handled below
  }

  const mem = getOrCreateMemoryTimeline(fid, { ...meta, ...facRecord });
  const decorated = decorateExperiences(mem.experiences);
  const totalMonths = calcMergedMonths(mem.experiences);
  const viewerStr = viewerIdentifier ? String(viewerIdentifier) : '';

  return {
    faculty_id: fid,
    headline: mem.headline || `${meta.designation || 'Assistant Professor'} at SDM College of Engg & Tech, Dharwad`,
    about: mem.about || '',
    location: mem.location || 'Dharwad, Karnataka, India',
    cover_theme: mem.cover_theme || 'emerald',
    total_experience_months: totalMonths,
    total_experience_label: formatDurationMonths(totalMonths),
    experiences: decorated,
    grouped_experiences: groupExperiencesByInstitution(decorated),
    education: [...mem.education].sort((a, b) => (b.end_year || b.start_year || 0) - (a.end_year || a.start_year || 0)),
    skills: [...mem.skills]
      .sort((a, b) => (b.endorsements || 0) - (a.endorsements || 0))
      .map(s => ({
        ...s,
        endorsed_by: s.endorsed_by || [],
        viewer_endorsed: viewerStr ? (s.endorsed_by || []).includes(viewerStr) : false
      }))
  };
}

async function updateFacultyBio(facultyId, data = {}) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  const { headline, about, location, cover_theme } = data;

  try {
    if (facRecord && facRecord.user_id) await ensureDbTimelineSeeded(facRecord);
    await db.query(
      `UPDATE faculty
       SET headline = COALESCE($1, headline),
           about = COALESCE($2, about),
           location = COALESCE($3, location),
           cover_theme = COALESCE($4, cover_theme)
       WHERE faculty_id = $5`,
      [headline !== undefined ? headline : null, about !== undefined ? about : null, location !== undefined ? location : null, cover_theme !== undefined ? cover_theme : null, fid]
    );
  } catch (_) {}

  const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
  if (headline !== undefined) mem.headline = headline;
  if (about !== undefined) mem.about = about;
  if (location !== undefined) mem.location = location;
  if (cover_theme !== undefined) mem.cover_theme = cover_theme;

  return getFacultyTimeline(fid);
}

async function addExperience(facultyId, payload = {}) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  if (!payload.title || !payload.organization || !payload.start_year) {
    throw new Error('Role title, institution/organization, and start year are required.');
  }

  const skillsArr = Array.isArray(payload.skills)
    ? payload.skills.map(s => String(s).trim()).filter(Boolean)
    : String(payload.skills || '').split(',').map(s => s.trim()).filter(Boolean);

  const isCurrent = Boolean(payload.is_current);
  const sMonth = payload.start_month ? parseInt(payload.start_month, 10) : 1;
  const sYear = parseInt(payload.start_year, 10);
  const eMonth = isCurrent ? null : (payload.end_month ? parseInt(payload.end_month, 10) : null);
  const eYear = isCurrent ? null : (payload.end_year ? parseInt(payload.end_year, 10) : null);

  try {
    if (facRecord && facRecord.user_id) await ensureDbTimelineSeeded(facRecord);
    await db.query(
      `INSERT INTO faculty_experiences
        (faculty_id, title, organization, employment_type, location, work_mode, start_month, start_year, end_month, end_year, is_current, description, skills)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)`,
      [
        fid, payload.title.trim(), payload.organization.trim(),
        payload.employment_type || 'Full-time', payload.location || null, payload.work_mode || null,
        sMonth, sYear, eMonth, eYear, isCurrent, payload.description || null, JSON.stringify(skillsArr)
      ]
    );
    await syncFacultyCareerSummary(fid);
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    mem.experiences.push({
      exp_id: ++nextMemId,
      title: payload.title.trim(),
      organization: payload.organization.trim(),
      employment_type: payload.employment_type || 'Full-time',
      location: payload.location || '',
      work_mode: payload.work_mode || '',
      start_month: sMonth,
      start_year: sYear,
      end_month: eMonth,
      end_year: eYear,
      is_current: isCurrent,
      description: payload.description || '',
      skills: skillsArr
    });
  }

  return getFacultyTimeline(fid);
}

async function updateExperience(facultyId, expId, payload = {}) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  const idNum = parseInt(expId, 10);

  const skillsArr = payload.skills !== undefined
    ? (Array.isArray(payload.skills)
        ? payload.skills.map(s => String(s).trim()).filter(Boolean)
        : String(payload.skills || '').split(',').map(s => s.trim()).filter(Boolean))
    : undefined;

  const isCurrent = payload.is_current !== undefined ? Boolean(payload.is_current) : undefined;

  try {
    await db.query(
      `UPDATE faculty_experiences
       SET title = COALESCE($1, title),
           organization = COALESCE($2, organization),
           employment_type = COALESCE($3, employment_type),
           location = COALESCE($4, location),
           work_mode = COALESCE($5, work_mode),
           start_month = COALESCE($6, start_month),
           start_year = COALESCE($7, start_year),
           end_month = CASE WHEN $10::boolean IS TRUE THEN NULL ELSE COALESCE($8, end_month) END,
           end_year = CASE WHEN $10::boolean IS TRUE THEN NULL ELSE COALESCE($9, end_year) END,
           is_current = COALESCE($10, is_current),
           description = COALESCE($11, description),
           skills = COALESCE($12::jsonb, skills),
           updated_at = CURRENT_TIMESTAMP
       WHERE exp_id = $13 AND faculty_id = $14`,
      [
        payload.title?.trim() || null, payload.organization?.trim() || null,
        payload.employment_type || null, payload.location !== undefined ? payload.location : null,
        payload.work_mode !== undefined ? payload.work_mode : null,
        payload.start_month ? parseInt(payload.start_month, 10) : null,
        payload.start_year ? parseInt(payload.start_year, 10) : null,
        payload.end_month ? parseInt(payload.end_month, 10) : null,
        payload.end_year ? parseInt(payload.end_year, 10) : null,
        isCurrent !== undefined ? isCurrent : null,
        payload.description !== undefined ? payload.description : null,
        skillsArr !== undefined ? JSON.stringify(skillsArr) : null,
        idNum, fid
      ]
    );
    await syncFacultyCareerSummary(fid);
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    const item = mem.experiences.find(e => Number(e.exp_id) === idNum);
    if (item) {
      if (payload.title) item.title = payload.title.trim();
      if (payload.organization) item.organization = payload.organization.trim();
      if (payload.employment_type !== undefined) item.employment_type = payload.employment_type;
      if (payload.location !== undefined) item.location = payload.location;
      if (payload.work_mode !== undefined) item.work_mode = payload.work_mode;
      if (payload.start_month) item.start_month = parseInt(payload.start_month, 10);
      if (payload.start_year) item.start_year = parseInt(payload.start_year, 10);
      if (isCurrent !== undefined) {
        item.is_current = isCurrent;
        if (isCurrent) { item.end_month = null; item.end_year = null; }
      }
      if (!item.is_current) {
        if (payload.end_month !== undefined) item.end_month = payload.end_month ? parseInt(payload.end_month, 10) : null;
        if (payload.end_year !== undefined) item.end_year = payload.end_year ? parseInt(payload.end_year, 10) : null;
      }
      if (payload.description !== undefined) item.description = payload.description;
      if (skillsArr !== undefined) item.skills = skillsArr;
    }
  }

  return getFacultyTimeline(fid);
}

async function deleteExperience(facultyId, expId) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  const idNum = parseInt(expId, 10);

  try {
    await db.query(`DELETE FROM faculty_experiences WHERE exp_id = $1 AND faculty_id = $2`, [idNum, fid]);
    await syncFacultyCareerSummary(fid);
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    mem.experiences = mem.experiences.filter(e => Number(e.exp_id) !== idNum);
  }

  return getFacultyTimeline(fid);
}

async function addEducation(facultyId, payload = {}) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  if (!payload.institution || !payload.degree) {
    throw new Error('Institution and degree are required.');
  }

  try {
    if (facRecord && facRecord.user_id) await ensureDbTimelineSeeded(facRecord);
    await db.query(
      `INSERT INTO faculty_education (faculty_id, institution, degree, field_of_study, start_year, end_year, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        fid, payload.institution.trim(), payload.degree.trim(),
        payload.field_of_study || null,
        payload.start_year ? parseInt(payload.start_year, 10) : null,
        payload.end_year ? parseInt(payload.end_year, 10) : null,
        payload.description || null
      ]
    );
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    mem.education.push({
      edu_id: ++nextMemId,
      institution: payload.institution.trim(),
      degree: payload.degree.trim(),
      field_of_study: payload.field_of_study || '',
      start_year: payload.start_year ? parseInt(payload.start_year, 10) : null,
      end_year: payload.end_year ? parseInt(payload.end_year, 10) : null,
      description: payload.description || ''
    });
  }

  return getFacultyTimeline(fid);
}

async function updateEducation(facultyId, eduId, payload = {}) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  const idNum = parseInt(eduId, 10);

  try {
    await db.query(
      `UPDATE faculty_education
       SET institution = COALESCE($1, institution),
           degree = COALESCE($2, degree),
           field_of_study = COALESCE($3, field_of_study),
           start_year = COALESCE($4, start_year),
           end_year = COALESCE($5, end_year),
           description = COALESCE($6, description)
       WHERE edu_id = $7 AND faculty_id = $8`,
      [
        payload.institution?.trim() || null, payload.degree?.trim() || null,
        payload.field_of_study !== undefined ? payload.field_of_study : null,
        payload.start_year ? parseInt(payload.start_year, 10) : null,
        payload.end_year ? parseInt(payload.end_year, 10) : null,
        payload.description !== undefined ? payload.description : null,
        idNum, fid
      ]
    );
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    const item = mem.education.find(e => Number(e.edu_id) === idNum);
    if (item) {
      if (payload.institution) item.institution = payload.institution.trim();
      if (payload.degree) item.degree = payload.degree.trim();
      if (payload.field_of_study !== undefined) item.field_of_study = payload.field_of_study;
      if (payload.start_year !== undefined) item.start_year = payload.start_year ? parseInt(payload.start_year, 10) : null;
      if (payload.end_year !== undefined) item.end_year = payload.end_year ? parseInt(payload.end_year, 10) : null;
      if (payload.description !== undefined) item.description = payload.description;
    }
  }

  return getFacultyTimeline(fid);
}

async function deleteEducation(facultyId, eduId) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  const idNum = parseInt(eduId, 10);

  try {
    await db.query(`DELETE FROM faculty_education WHERE edu_id = $1 AND faculty_id = $2`, [idNum, fid]);
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    mem.education = mem.education.filter(e => Number(e.edu_id) !== idNum);
  }

  return getFacultyTimeline(fid);
}

async function addSkill(facultyId, skillName) {
  const clean = String(skillName || '').trim();
  if (!clean) throw new Error('Skill name is required.');
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);

  try {
    if (facRecord && facRecord.user_id) await ensureDbTimelineSeeded(facRecord);
    await db.query(
      `INSERT INTO faculty_skills (faculty_id, skill_name, endorsements, endorsed_by)
       VALUES ($1, $2, 0, '[]'::jsonb)
       ON CONFLICT (faculty_id, skill_name) DO NOTHING`,
      [fid, clean]
    );
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    if (!mem.skills.some(s => s.skill_name.toLowerCase() === clean.toLowerCase())) {
      mem.skills.push({ skill_id: ++nextMemId, skill_name: clean, endorsements: 0, endorsed_by: [] });
    }
  }

  return getFacultyTimeline(fid);
}

async function deleteSkill(facultyId, skillIdOrName) {
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  const idNum = parseInt(skillIdOrName, 10);

  try {
    if (!Number.isNaN(idNum)) {
      await db.query(`DELETE FROM faculty_skills WHERE skill_id = $1 AND faculty_id = $2`, [idNum, fid]);
    } else {
      await db.query(`DELETE FROM faculty_skills WHERE LOWER(skill_name) = LOWER($1) AND faculty_id = $2`, [String(skillIdOrName), fid]);
    }
  } catch (_) {
    const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
    mem.skills = mem.skills.filter(s =>
      (!Number.isNaN(idNum) ? Number(s.skill_id) !== idNum : s.skill_name.toLowerCase() !== String(skillIdOrName).toLowerCase())
    );
  }

  return getFacultyTimeline(fid);
}

/**
 * Toggle Endorse / Endorsed on a faculty skill (#5 Peer Endorsements)
 */
async function toggleSkillEndorsement(facultyId, skillIdOrName, viewerIdentifier) {
  const viewer = String(viewerIdentifier || 'anonymous').trim();
  const facRecord = await resolveFacultyRecord(facultyId);
  const fid = facRecord ? facRecord.faculty_id : resolveCanonicalFacultyKey(facultyId);
  const idNum = parseInt(skillIdOrName, 10);

  try {
    if (facRecord && facRecord.user_id) await ensureDbTimelineSeeded(facRecord);
    const sRes = !Number.isNaN(idNum)
      ? await db.query(`SELECT * FROM faculty_skills WHERE skill_id = $1 AND faculty_id = $2`, [idNum, fid])
      : await db.query(`SELECT * FROM faculty_skills WHERE LOWER(skill_name) = LOWER($1) AND faculty_id = $2`, [String(skillIdOrName), fid]);

    if (sRes.rows.length > 0) {
      const sk = sRes.rows[0];
      const list = Array.isArray(sk.endorsed_by) ? [...sk.endorsed_by] : [];
      const existsIdx = list.indexOf(viewer);
      let newCount = Number(sk.endorsements || 0);
      if (existsIdx >= 0) {
        list.splice(existsIdx, 1);
        newCount = Math.max(0, newCount - 1);
      } else {
        list.push(viewer);
        newCount += 1;
      }
      await db.query(
        `UPDATE faculty_skills SET endorsements = $1, endorsed_by = $2::jsonb WHERE skill_id = $3`,
        [newCount, JSON.stringify(list), sk.skill_id]
      );
      return getFacultyTimeline(fid, facRecord, viewer);
    }
  } catch (_) {}

  const mem = getOrCreateMemoryTimeline(fid, facRecord || {});
  const sk = mem.skills.find(s =>
    !Number.isNaN(idNum) ? Number(s.skill_id) === idNum : s.skill_name.toLowerCase() === String(skillIdOrName).toLowerCase()
  );
  if (sk) {
    sk.endorsed_by = sk.endorsed_by || [];
    const idx = sk.endorsed_by.indexOf(viewer);
    if (idx >= 0) {
      sk.endorsed_by.splice(idx, 1);
      sk.endorsements = Math.max(0, (sk.endorsements || 0) - 1);
    } else {
      sk.endorsed_by.push(viewer);
      sk.endorsements = (sk.endorsements || 0) + 1;
    }
  }
  return getFacultyTimeline(fid, facRecord || {}, viewer);
}

/**
 * Bulk Import Career / Promotion Timeline rows (#4 HOD/Admin Bulk Career Import)
 */
async function importCareerHistoryRows(rows = []) {
  let importedCount = 0;
  let skippedCount = 0;
  const touchedFaculty = new Set();

  for (const row of rows) {
    const rawFid = row.faculty_id || row.emp_code || row.code;
    const title = row.title || row.designation || row.role;
    const org = row.organization || row.college || row.institution || 'SDM College of Engg & Tech, Dharwad';
    const startYear = parseInt(row.start_year || row.from_year, 10);

    if (!rawFid || !title || Number.isNaN(startYear)) {
      skippedCount++;
      continue;
    }

    const startMonth = row.start_month ? parseInt(row.start_month, 10) : 8;
    const endYear = row.end_year ? parseInt(row.end_year, 10) : null;
    const endMonth = row.end_month ? parseInt(row.end_month, 10) : null;
    const curFlag = String(row.is_current || row.current || row.end_year || '').toLowerCase();
    const isCurrent = row.is_current === true || curFlag === 'true' || curFlag === 'yes' || curFlag === 'present' || (!endYear && row.is_current !== false);

    await addExperience(rawFid, {
      title,
      organization: org,
      employment_type: row.employment_type || 'Full-time',
      location: row.location || 'Dharwad, Karnataka, India',
      work_mode: row.work_mode || 'On-site',
      start_month: startMonth,
      start_year: startYear,
      end_month: isCurrent ? null : endMonth,
      end_year: isCurrent ? null : endYear,
      is_current: isCurrent,
      description: row.description || '',
      skills: row.skills || ''
    });

    touchedFaculty.add(resolveCanonicalFacultyKey(rawFid));
    importedCount++;
  }

  return {
    success: true,
    importedCount,
    skippedCount,
    facultyUpdated: touchedFaculty.size,
    message: `Imported ${importedCount} career milestone(s) across ${touchedFaculty.size} faculty member(s).`
  };
}

/**
 * Get all skills map across faculty (used for Faculty Directory Skill Filtering #5)
 */
async function getSkillsIndexByFaculty() {
  const map = {};
  try {
    const res = await db.query(`SELECT faculty_id, skill_name FROM faculty_skills`);
    for (const r of res.rows) {
      const k = r.faculty_id;
      if (!map[k]) map[k] = [];
      map[k].push(r.skill_name);
    }
  } catch (_) {}

  for (const [k, seed] of Object.entries(SEEDED_TIMELINES)) {
    const mem = memoryTimelines[k] || seed;
    if (!map[k] || map[k].length === 0) {
      map[k] = (mem.skills || []).map(s => s.skill_name);
    }
  }
  return map;
}

module.exports = {
  getFacultyTimeline,
  updateFacultyBio,
  addExperience,
  updateExperience,
  deleteExperience,
  addEducation,
  updateEducation,
  deleteEducation,
  addSkill,
  deleteSkill,
  toggleSkillEndorsement,
  syncFacultyCareerSummary,
  importCareerHistoryRows,
  getSkillsIndexByFaculty,
  SEEDED_TIMELINES
};
