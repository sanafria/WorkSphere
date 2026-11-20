/**
 * Department MoUs & Industry Collaborations Controller
 * Manages official Department MoUs, scopes, coordinators, and document links
 */

const db = require('../config/db');

// Fallback in-memory list if DB query fails
const FALLBACK_MOUS = [
  {
    mou_id: 1,
    mou_number: 'MOU-SDMCET-ISE-2024-01',
    title: 'Memorandum of Understanding with Advanced Electronic Systems & Solutions (ALS)',
    partner_organization: 'Advanced Electronic Systems and Solutions (ALS)',
    partner_contact_person: 'Sunil T Shambhatnavar',
    partner_position: 'CEO',
    partner_email: 'sunil@aesindia.net',
    partner_phone: '+91-9019062761 / 9886059662',
    partner_address: '# 22, 4th Floor, 4th Main, 5th Cross, Rajajinagar Industrial Town, Bengaluru - 560044',
    gstin: '29AELPS7644K1ZL',
    department: 'Information Science & Engineering',
    college: 'SDM College of Engineering and Technology, Dharwad',
    hod_name: 'Dr. J. D. Pujari',
    coordinator_id: 'ISDT34',
    coordinator_name: 'Dr. Rajashekarappa',
    coordinator_phone: '9008291634',
    coordinator_email: 'rajashekarmb@gmail.com',
    signatory_college: 'Dr. Ramesh L. Chakrasali',
    signatory_college_role: 'Principal',
    signatory_partner: 'Sunil T Shambhatnavar',
    signatory_partner_role: 'CEO',
    witness_college: 'Prof. V. K. Parvati',
    witness_partner: 'Srinath D.S.',
    effective_date: '2024-11-26',
    validity_years: 2,
    expiry_date: '2026-11-25',
    status: 'Active',
    financial_terms: 'Non-commercial academic collaboration (No financial offerings)',
    scope_of_work: [
      'Internships for Students',
      'Technical Workshops & Bootcamps',
      'Faculty Development Programs (FDP)',
      'Short Term Training Programs (STTP)',
      'Full Stack Development Trainings',
      'Consultancy Projects & Product Solutions',
      'Mini and Major Capstone Projects',
      'Talent Acquisition & Placement Opportunities'
    ],
    document_file_name: 'SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf',
    document_url: '/uploads/mous/SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf',
    notes: 'Official MoU file maintained by Dr. Rajashekarappa (Assistant Professor, ISE Dept). Focuses on Web solutions, software development, workshops, internships, and talent acquisition.'
  }
];

const getMous = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    let query = `
      SELECT mou_id, mou_number, title, partner_organization, partner_contact_person, partner_position,
             partner_email, partner_phone, partner_address, gstin, department, college, hod_name,
             coordinator_id, coordinator_name, coordinator_phone, coordinator_email,
             signatory_college, signatory_college_role, signatory_partner, signatory_partner_role,
             witness_college, witness_partner,
             TO_CHAR(effective_date, 'YYYY-MM-DD') AS effective_date,
             validity_years,
             TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date,
             status, financial_terms, scope_of_work, document_file_name, document_url, notes,
             created_at
      FROM department_mous
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      params.push(status);
      query += ` AND LOWER(status) = LOWER($${params.length})`;
    }

    if (search) {
      params.push(`%${search.trim()}%`);
      query += ` AND (
        title ILIKE $${params.length} OR 
        partner_organization ILIKE $${params.length} OR 
        coordinator_name ILIKE $${params.length} OR 
        mou_number ILIKE $${params.length}
      )`;
    }

    query += ` ORDER BY effective_date DESC`;

    const result = await db.query(query, params);
    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows.length > 0 ? result.rows : FALLBACK_MOUS
    });
  } catch (error) {
    console.warn('[MoU Controller] DB query failed, falling back to real record:', error.message);
    return res.status(200).json({
      success: true,
      count: FALLBACK_MOUS.length,
      data: FALLBACK_MOUS
    });
  }
};

const getMouById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isNum = !isNaN(parseInt(id, 10));

    const query = `
      SELECT mou_id, mou_number, title, partner_organization, partner_contact_person, partner_position,
             partner_email, partner_phone, partner_address, gstin, department, college, hod_name,
             coordinator_id, coordinator_name, coordinator_phone, coordinator_email,
             signatory_college, signatory_college_role, signatory_partner, signatory_partner_role,
             witness_college, witness_partner,
             TO_CHAR(effective_date, 'YYYY-MM-DD') AS effective_date,
             validity_years,
             TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date,
             status, financial_terms, scope_of_work, document_file_name, document_url, notes,
             created_at
      FROM department_mous
      WHERE ${isNum ? 'mou_id = $1 OR mou_number = $1' : 'mou_number = $1'}
    `;
    const result = await db.query(query, [id]);
    if (result.rows.length > 0) {
      return res.status(200).json({
        success: true,
        data: result.rows[0]
      });
    }

    const found = FALLBACK_MOUS.find(m => String(m.mou_id) === String(id) || m.mou_number === id);
    if (found) {
      return res.status(200).json({ success: true, data: found });
    }

    return res.status(404).json({ success: false, message: 'MoU record not found.' });
  } catch (error) {
    next(error);
  }
};

const createMou = async (req, res, next) => {
  try {
    const {
      mou_number, title, partner_organization, partner_contact_person, partner_position,
      partner_email, partner_phone, partner_address, gstin, department, college,
      hod_name, coordinator_id, coordinator_name, coordinator_phone, coordinator_email,
      signatory_college, signatory_partner, effective_date, validity_years, expiry_date,
      status, financial_terms, scope_of_work, document_file_name, document_url, notes
    } = req.body;

    const query = `
      INSERT INTO department_mous (
        mou_number, title, partner_organization, partner_contact_person, partner_position,
        partner_email, partner_phone, partner_address, gstin, department, college,
        hod_name, coordinator_id, coordinator_name, coordinator_phone, coordinator_email,
        signatory_college, signatory_partner, effective_date, validity_years, expiry_date,
        status, financial_terms, scope_of_work, document_file_name, document_url, notes
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
        $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27
      )
      RETURNING *
    `;

    const values = [
      mou_number, title, partner_organization, partner_contact_person, partner_position,
      partner_email, partner_phone, partner_address, gstin,
      department || 'Information Science & Engineering',
      college || 'SDM College of Engineering and Technology, Dharwad',
      hod_name || 'Dr. J. D. Pujari',
      coordinator_id || 'ISDT34',
      coordinator_name || 'Dr. Rajashekarappa',
      coordinator_phone || '9008291634',
      coordinator_email || 'rajashekarmb@gmail.com',
      signatory_college || 'Dr. Ramesh L. Chakrasali',
      signatory_partner || 'Sunil T Shambhatnavar',
      effective_date || new Date(),
      validity_years || 2,
      expiry_date || new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000),
      status || 'Active',
      financial_terms || 'Non-commercial academic collaboration',
      scope_of_work || [],
      document_file_name || 'mou.pdf',
      document_url || '/uploads/mous/SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf',
      notes || ''
    ];

    const result = await db.query(query, values);
    return res.status(201).json({
      success: true,
      message: 'MoU recorded successfully.',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMous,
  getMouById,
  createMou
};
