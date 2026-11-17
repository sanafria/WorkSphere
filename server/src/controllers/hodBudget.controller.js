/**
 * HOD Budget Controller
 * Endpoints for Department Budget Overview, Expenses ledger, and Add Expense
 */

const budgetService = require('../services/hodBudget.service');

const getBudgetOverview = async (req, res, next) => {
  try {
    const { academic_year, department } = req.query;
    const summary = await budgetService.getBudgetSummary(academic_year, department);
    return res.status(200).json({
      success: true,
      data: summary
    });
  } catch (err) {
    next(err);
  }
};

const getExpenses = async (req, res, next) => {
  try {
    const { category, status, search, academic_year, department } = req.query;
    const expenses = await budgetService.getExpenses({ category, status, search, academic_year, department });
    return res.status(200).json({
      success: true,
      data: expenses
    });
  } catch (err) {
    next(err);
  }
};

const createExpense = async (req, res, next) => {
  try {
    const newExpense = await budgetService.addExpense(req.body);
    return res.status(201).json({
      success: true,
      message: 'Expense recorded successfully.',
      data: newExpense
    });
  } catch (err) {
    next(err);
  }
};

const updateExpenseStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updated = await budgetService.updateExpenseStatus(id, status);
    return res.status(200).json({
      success: true,
      message: 'Expense status updated.',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

const deleteExpense = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await budgetService.deleteExpense(id);
    return res.status(200).json({
      success: true,
      message: 'Expense deleted successfully.',
      data: result
    });
  } catch (err) {
    next(err);
  }
};

const setSanctionedBudget = async (req, res, next) => {
  try {
    const updated = await budgetService.updateSanctionedBudget(req.body);
    return res.status(200).json({
      success: true,
      message: 'Sanctioned budget updated successfully.',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getBudgetOverview,
  getExpenses,
  createExpense,
  updateExpenseStatus,
  deleteExpense,
  setSanctionedBudget
};
