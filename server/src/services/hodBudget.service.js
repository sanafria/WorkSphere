/**
 * HOD Department Budget Service
 * Handles departmental annual budget allocation, category tracking, and expenditure ledger.
 */

const db = require('../config/db');

// In-memory fallback if database is offline (initialized to 0.00 as requested)
const FALLBACK_HEADS = [
  { category: 'Lab Infrastructure & Hardware', allocated_amount: 0.00 },
  { category: 'Software Licenses & Cloud Tools', allocated_amount: 0.00 },
  { category: 'Research & Faculty Development', allocated_amount: 0.00 },
  { category: 'Student Workshops & Hackathons', allocated_amount: 0.00 },
  { category: 'Consumables & Office Supplies', allocated_amount: 0.00 }
];

let fallbackExpenses = [];

/**
 * Get comprehensive budget summary including totals and category breakdowns
 */
const getBudgetSummary = async (academicYear = '2026-2027', department = 'Information Science & Engineering') => {
  try {
    const headsRes = await db.query(
      `SELECT category, allocated_amount 
       FROM department_budget_heads 
       WHERE academic_year = $1 AND department = $2 
       ORDER BY id ASC`,
      [academicYear, department]
    );

    const expRes = await db.query(
      `SELECT id, expense_date, category, title, vendor, invoice_no, requested_by, amount, status, notes
       FROM department_budget_expenses
       WHERE academic_year = $1 AND department = $2
       ORDER BY expense_date DESC, id DESC`,
      [academicYear, department]
    );

    const heads = headsRes.rows.length > 0 ? headsRes.rows : FALLBACK_HEADS;
    const expenses = expRes.rows.length > 0 ? expRes.rows : fallbackExpenses;

    return computeBudgetMetrics(heads, expenses, academicYear, department);
  } catch (err) {
    console.warn('[hodBudget.service] Database query failed, using in-memory fallback:', err.message);
    return computeBudgetMetrics(FALLBACK_HEADS, fallbackExpenses, academicYear, department);
  }
};

/**
 * Compute KPI totals, burn rates, and category statistics
 */
function computeBudgetMetrics(heads, expenses, academicYear, department) {
  let totalAllocated = 0;
  heads.forEach(h => {
    totalAllocated += parseFloat(h.allocated_amount || 0);
  });

  let totalSpent = 0;
  let totalPending = 0;

  const categoryMap = {};
  heads.forEach(h => {
    categoryMap[h.category] = {
      category: h.category,
      allocated: parseFloat(h.allocated_amount || 0),
      spent: 0,
      pending: 0,
      balance: parseFloat(h.allocated_amount || 0),
      utilization_pct: 0
    };
  });

  expenses.forEach(e => {
    const amt = parseFloat(e.amount || 0);
    const cat = e.category;
    if (e.status === 'Disbursed' || e.status === 'Approved') {
      totalSpent += amt;
      if (categoryMap[cat]) {
        categoryMap[cat].spent += amt;
      }
    } else if (e.status === 'Pending') {
      totalPending += amt;
      if (categoryMap[cat]) {
        categoryMap[cat].pending += amt;
      }
    }
  });

  const categories = Object.values(categoryMap).map(c => {
    const balance = Math.max(0, c.allocated - c.spent);
    const pct = c.allocated > 0 ? Math.min(100, Math.round((c.spent / c.allocated) * 1000) / 10) : 0;
    return {
      ...c,
      balance,
      utilization_pct: pct
    };
  });

  const balanceRemaining = Math.max(0, totalAllocated - totalSpent);
  const overallUtilizationPct = totalAllocated > 0 
    ? Math.min(100, Math.round((totalSpent / totalAllocated) * 1000) / 10) 
    : 0;

  return {
    academic_year: academicYear,
    department,
    kpis: {
      total_allocated: totalAllocated,
      total_spent: totalSpent,
      balance_remaining: balanceRemaining,
      utilization_pct: overallUtilizationPct,
      pending_approvals: totalPending,
      total_transactions: expenses.length
    },
    categories,
    recent_expenses: expenses.slice(0, 10)
  };
}

/**
 * Get expenses with search and filter
 */
const getExpenses = async (filters = {}) => {
  const { category, status, search, academic_year = '2026-2027', department = 'Information Science & Engineering' } = filters;

  try {
    let query = `
      SELECT id, TO_CHAR(expense_date, 'YYYY-MM-DD') AS expense_date, category, title, vendor, invoice_no, requested_by, amount, status, notes
      FROM department_budget_expenses
      WHERE academic_year = $1 AND department = $2
    `;
    const params = [academic_year, department];

    if (category) {
      params.push(category);
      query += ` AND category = $${params.length}`;
    }

    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim().toLowerCase()}%`);
      query += ` AND (LOWER(title) LIKE $${params.length} OR LOWER(vendor) LIKE $${params.length} OR LOWER(invoice_no) LIKE $${params.length} OR LOWER(requested_by) LIKE $${params.length})`;
    }

    query += ` ORDER BY expense_date DESC, id DESC`;

    const res = await db.query(query, params);
    return res.rows;
  } catch (err) {
    console.warn('[hodBudget.service] Falling back to in-memory expenses:', err.message);
    let results = [...fallbackExpenses];
    if (category) results = results.filter(e => e.category === category);
    if (status) results = results.filter(e => e.status === status);
    if (search) {
      const q = search.trim().toLowerCase();
      results = results.filter(e => 
        (e.title && e.title.toLowerCase().includes(q)) ||
        (e.vendor && e.vendor.toLowerCase().includes(q)) ||
        (e.invoice_no && e.invoice_no.toLowerCase().includes(q)) ||
        (e.requested_by && e.requested_by.toLowerCase().includes(q))
      );
    }
    return results;
  }
};

/**
 * Add a new expense
 */
const addExpense = async (data) => {
  const {
    category,
    title,
    vendor = '',
    invoice_no = '',
    requested_by = 'HOD',
    amount,
    status = 'Approved',
    notes = '',
    expense_date = new Date().toISOString().split('T')[0],
    academic_year = '2026-2027',
    department = 'Information Science & Engineering'
  } = data;

  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    const err = new Error('Amount must be a positive number.');
    err.status = 400;
    throw err;
  }

  if (!category || !title) {
    const err = new Error('Category and Title are required.');
    err.status = 400;
    throw err;
  }

  try {
    const res = await db.query(
      `INSERT INTO department_budget_expenses 
        (department, academic_year, expense_date, category, title, vendor, invoice_no, requested_by, amount, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, TO_CHAR(expense_date, 'YYYY-MM-DD') AS expense_date, category, title, vendor, invoice_no, requested_by, amount, status, notes`,
      [department, academic_year, expense_date, category, title, vendor, invoice_no, requested_by, numAmount, status, notes]
    );
    return res.rows[0];
  } catch (err) {
    console.warn('[hodBudget.service] DB insert failed, adding to in-memory store:', err.message);
    const newId = fallbackExpenses.length > 0 ? Math.max(...fallbackExpenses.map(e => e.id)) + 1 : 1;
    const item = {
      id: newId,
      department,
      academic_year,
      expense_date,
      category,
      title,
      vendor,
      invoice_no,
      requested_by,
      amount: numAmount,
      status,
      notes
    };
    fallbackExpenses.unshift(item);
    return item;
  }
};

/**
 * Update expense status (e.g. Approved -> Disbursed or Rejected)
 */
const updateExpenseStatus = async (id, status) => {
  try {
    const res = await db.query(
      `UPDATE department_budget_expenses
       SET status = $1
       WHERE id = $2
       RETURNING id, status`,
      [status, id]
    );
    if (res.rows.length === 0) {
      throw new Error(`Expense with ID ${id} not found.`);
    }
    return res.rows[0];
  } catch (err) {
    const item = fallbackExpenses.find(e => String(e.id) === String(id));
    if (!item) throw new Error(`Expense with ID ${id} not found.`);
    item.status = status;
    return item;
  }
};

/**
 * Delete expense
 */
const deleteExpense = async (id) => {
  try {
    await db.query(`DELETE FROM department_budget_expenses WHERE id = $1`, [id]);
    return { success: true, deletedId: id };
  } catch (err) {
    const idx = fallbackExpenses.findIndex(e => String(e.id) === String(id));
    if (idx !== -1) fallbackExpenses.splice(idx, 1);
    return { success: true, deletedId: id };
  }
};

/**
 * Update sanctioned budget allocations
 * payload can be:
 * 1. { allocations: [{ category: '...', amount: 100000 }, ...] }
 * 2. or { total_sanctioned: 2500000 } which distributes across categories, or
 * 3. { category: '...', amount: 500000 }
 */
const updateSanctionedBudget = async (payload, academicYear = '2026-2027', department = 'Information Science & Engineering') => {
  let items = [];

  if (Array.isArray(payload.allocations)) {
    items = payload.allocations;
  } else if (payload.category && payload.amount !== undefined) {
    items = [{ category: payload.category, amount: payload.amount }];
  } else if (payload.total_sanctioned !== undefined) {
    const total = parseFloat(payload.total_sanctioned) || 0;
    // Standard 5-category distribution if total is provided
    items = [
      { category: 'Lab Infrastructure & Hardware', amount: Math.round(total * 0.36) },
      { category: 'Software Licenses & Cloud Tools', amount: Math.round(total * 0.24) },
      { category: 'Research & Faculty Development', amount: Math.round(total * 0.16) },
      { category: 'Student Workshops & Hackathons', amount: Math.round(total * 0.14) },
      { category: 'Consumables & Office Supplies', amount: Math.round(total * 0.10) }
    ];
  }

  for (const item of items) {
    const amt = parseFloat(item.amount !== undefined ? item.amount : (item.allocated_amount || 0));
    const cat = item.category;
    if (!cat) continue;

    try {
      await db.query(
        `INSERT INTO department_budget_heads (department, academic_year, category, allocated_amount)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (department, academic_year, category)
         DO UPDATE SET allocated_amount = EXCLUDED.allocated_amount`,
        [department, academicYear, cat, amt]
      );
    } catch (err) {
      console.warn('[hodBudget.service] DB update head error:', err.message);
    }

    // Also update in-memory FALLBACK_HEADS
    const fb = FALLBACK_HEADS.find(h => h.category === cat);
    if (fb) fb.allocated_amount = amt;
    else FALLBACK_HEADS.push({ category: cat, allocated_amount: amt });
  }

  return await getBudgetSummary(academicYear, department);
};

module.exports = {
  getBudgetSummary,
  getExpenses,
  addExpense,
  updateExpenseStatus,
  deleteExpense,
  updateSanctionedBudget
};
