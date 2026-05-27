import { storage } from './storage.js';
import { generateId, formatCurrency, sanitizeHTML, getTodayDateString, formatDate, getMonthRange } from './utils.js';

// Application State
let state = {
  transactions: [],
  settings: null,
  filters: {
    month: '', // YYYY-MM
    type: 'all',
    category: 'all',
    search: ''
  },
  undoAction: null,
  undoTimeout: null
};

// DOM Elements
const els = {
  // Modals
  transactionModal: document.getElementById('transaction-modal'),
  settingsModal: document.getElementById('settings-modal'),
  toastContainer: document.getElementById('toast-container'),
  
  // Buttons
  btnSettings: document.getElementById('btn-settings'),
  btnAddDesktop: document.getElementById('btn-add-desktop'),
  btnAddMobile: document.getElementById('btn-add-mobile'),
  btnExportCsv: document.getElementById('btn-export-csv'),
  btnImportJson: document.getElementById('btn-import-json'),
  btnResetData: document.getElementById('btn-reset-data'),
  btnSaveSettings: document.getElementById('btn-save-settings'),

  // Forms
  transactionForm: document.getElementById('transaction-form'),
  
  // Settings Inputs
  setCurrency: document.getElementById('set-currency'),
  setBudget: document.getElementById('set-budget'),
  
  // Filters
  filterMonth: document.getElementById('filter-month'),
  filterType: document.getElementById('filter-type'),
  filterCategory: document.getElementById('filter-category'),
  searchInput: document.getElementById('search-input'),
  
  // Dashboard
  summaryIncome: document.getElementById('summary-income'),
  summaryExpense: document.getElementById('summary-expense'),
  summaryNet: document.getElementById('summary-net'),
  budgetCard: document.getElementById('budget-card'),
  budgetSpent: document.getElementById('budget-spent'),
  budgetTotal: document.getElementById('budget-total'),
  budgetProgress: document.getElementById('budget-progress'),
  budgetWarning: document.getElementById('budget-warning'),
  categoryBreakdown: document.getElementById('category-breakdown'),
  
  // Lists
  transactionsList: document.getElementById('transactions-list'),
  categorySuggestions: document.getElementById('category-suggestions'),
};

// Initialization
function init() {
  state.settings = storage.getSettings();
  state.transactions = storage.getTransactions();
  
  // Set default filter month to current month
  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  state.filters.month = currentMonth;
  els.filterMonth.value = currentMonth;

  attachEventListeners();
  renderAll();
}

// Event Listeners
function attachEventListeners() {
  // Modals
  els.btnAddDesktop.addEventListener('click', () => openTransactionModal());
  els.btnAddMobile.addEventListener('click', () => openTransactionModal());
  els.btnSettings.addEventListener('click', openSettingsModal);
  
  document.querySelectorAll('.btn-close-modal').forEach(btn => {
    btn.addEventListener('click', () => closeModal(els.transactionModal));
  });
  document.querySelectorAll('.btn-close-settings').forEach(btn => {
    btn.addEventListener('click', () => {
      saveSettings();
      closeModal(els.settingsModal);
    });
  });

  // Close modals on Esc
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(els.transactionModal);
      closeModal(els.settingsModal);
    }
  });

  // Transaction Form
  els.transactionForm.addEventListener('submit', handleTransactionSubmit);

  // Filters
  els.filterMonth.addEventListener('change', (e) => { state.filters.month = e.target.value; renderAll(); });
  els.filterType.addEventListener('change', (e) => { state.filters.type = e.target.value; renderTransactions(); });
  els.filterCategory.addEventListener('change', (e) => { state.filters.category = e.target.value; renderTransactions(); });
  els.searchInput.addEventListener('input', (e) => { state.filters.search = e.target.value.toLowerCase(); renderTransactions(); });

  // Settings / Data Tools
  els.btnExportCsv.addEventListener('click', exportToCSV);
  els.btnImportJson.addEventListener('change', importFromJSON);
  els.btnResetData.addEventListener('click', handleResetData);
}

// Render Functions
function renderAll() {
  updateFilterCategories();
  renderDashboard();
  renderTransactions();
}

function updateFilterCategories() {
  const categories = new Set(state.transactions.map(t => t.category));
  
  // Update datalist for inputs
  els.categorySuggestions.innerHTML = '';
  // Update filter select
  const currentCategory = state.filters.category;
  els.filterCategory.innerHTML = '<option value="all">All Categories</option>';

  Array.from(categories).sort().forEach(cat => {
    // Datalist
    const option1 = document.createElement('option');
    option1.value = sanitizeHTML(cat);
    els.categorySuggestions.appendChild(option1);
    
    // Filter
    const option2 = document.createElement('option');
    option2.value = sanitizeHTML(cat);
    option2.textContent = sanitizeHTML(cat);
    if (cat === currentCategory) option2.selected = true;
    els.filterCategory.appendChild(option2);
  });
}

function renderDashboard() {
  const { start, end } = getMonthRange(state.filters.month);
  
  const monthTxns = state.transactions.filter(t => t.date >= start && t.date <= end);
  
  let income = 0;
  let expense = 0;
  const categoriesMap = {};

  monthTxns.forEach(t => {
    if (t.type === 'income') {
      income += Number(t.amount);
    } else {
      expense += Number(t.amount);
      categoriesMap[t.category] = (categoriesMap[t.category] || 0) + Number(t.amount);
    }
  });

  const net = income - expense;

  // Update Summary
  els.summaryIncome.textContent = formatCurrency(income, state.settings.currency);
  els.summaryExpense.textContent = formatCurrency(expense, state.settings.currency);
  els.summaryNet.textContent = formatCurrency(net, state.settings.currency);
  els.summaryNet.className = `stat-value ${net >= 0 ? 'income' : 'expense'}`;

  // Update Budget
  const budget = Number(state.settings.budget);
  if (budget > 0) {
    els.budgetCard.style.display = 'block';
    els.budgetSpent.textContent = `Spent: ${formatCurrency(expense, state.settings.currency)}`;
    els.budgetTotal.textContent = `Budget: ${formatCurrency(budget, state.settings.currency)}`;
    
    const percentage = Math.min((expense / budget) * 100, 100);
    els.budgetProgress.style.width = `${percentage}%`;
    
    els.budgetProgress.className = 'progress-fill';
    els.budgetWarning.classList.add('hidden');
    
    if (percentage >= 100) {
      els.budgetProgress.classList.add('danger');
      els.budgetWarning.textContent = 'Budget Exceeded!';
      els.budgetWarning.classList.remove('hidden');
    } else if (percentage >= 80) {
      els.budgetProgress.classList.add('warning');
      els.budgetWarning.textContent = 'Nearing budget limit (80%+)';
      els.budgetWarning.classList.remove('hidden');
    }
  } else {
    els.budgetCard.style.display = 'none';
  }

  // Update Top Categories
  const sortedCategories = Object.entries(categoriesMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5); // top 5
    
  els.categoryBreakdown.innerHTML = '';
  if (sortedCategories.length === 0) {
    els.categoryBreakdown.innerHTML = '<p class="text-small">No expenses this month.</p>';
  } else {
    sortedCategories.forEach(([cat, amount]) => {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.justifyContent = 'space-between';
      row.style.marginBottom = '8px';
      row.innerHTML = `
        <span class="text-small">${sanitizeHTML(cat)}</span>
        <span class="text-small" style="font-weight: 500;">${formatCurrency(amount, state.settings.currency)}</span>
      `;
      els.categoryBreakdown.appendChild(row);
    });
  }
}

function renderTransactions() {
  const { start, end } = getMonthRange(state.filters.month);
  
  let filtered = state.transactions.filter(t => t.date >= start && t.date <= end);
  
  if (state.filters.type !== 'all') {
    filtered = filtered.filter(t => t.type === state.filters.type);
  }
  if (state.filters.category !== 'all') {
    filtered = filtered.filter(t => t.category === state.filters.category);
  }
  if (state.filters.search) {
    filtered = filtered.filter(t => 
      t.note?.toLowerCase().includes(state.filters.search) || 
      t.category.toLowerCase().includes(state.filters.search)
    );
  }

  // Sort descending by date, then amount
  filtered.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.amount - a.amount;
  });

  els.transactionsList.innerHTML = '';

  if (filtered.length === 0) {
    els.transactionsList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
        <h3>No transactions found</h3>
        <p>Adjust your filters or add a new transaction.</p>
      </div>
    `;
    return;
  }

  // Group by day
  let currentGroupDate = null;
  let currentGroupContainer = null;

  filtered.forEach(t => {
    if (t.date !== currentGroupDate) {
      currentGroupDate = t.date;
      
      const dayGroup = document.createElement('div');
      dayGroup.className = 'day-group';
      
      const header = document.createElement('div');
      header.className = 'day-header';
      header.textContent = formatDate(t.date);
      
      dayGroup.appendChild(header);
      currentGroupContainer = dayGroup;
      els.transactionsList.appendChild(dayGroup);
    }

    const item = document.createElement('div');
    item.className = 'transaction-item';
    
    // Icon depends on type
    const isIncome = t.type === 'income';
    const iconColor = isIncome ? 'var(--color-success)' : 'var(--color-error)';
    const iconSvg = isIncome 
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>';

    item.innerHTML = `
      <div class="transaction-main">
        <div class="transaction-icon" style="color: ${iconColor}; background-color: ${isIncome ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)'};">
          ${iconSvg}
        </div>
        <div class="transaction-details">
          <span class="transaction-title">${sanitizeHTML(t.category)}</span>
          ${t.note ? `<span class="transaction-meta">${sanitizeHTML(t.note)}</span>` : ''}
        </div>
      </div>
      <div class="transaction-amount ${t.type}">
        ${formatCurrency(t.amount, state.settings.currency)}
        <div class="transaction-actions">
          <button class="btn-ghost btn-edit" data-id="${t.id}" aria-label="Edit">
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="btn-ghost btn-delete" style="color: var(--color-error);" data-id="${t.id}" aria-label="Delete">
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      </div>
    `;

    // Attach local events
    item.querySelector('.btn-edit').addEventListener('click', () => openTransactionModal(t));
    item.querySelector('.btn-delete').addEventListener('click', () => handleDeleteTransaction(t));

    currentGroupContainer.appendChild(item);
  });
}

// Transaction Modal Logic
function openTransactionModal(txn = null) {
  document.getElementById('modal-title').textContent = txn ? 'Edit Transaction' : 'Add Transaction';
  
  if (txn) {
    document.getElementById('txn-id').value = txn.id;
    document.getElementById('txn-type').value = txn.type;
    document.getElementById('txn-amount').value = txn.amount;
    document.getElementById('txn-category').value = txn.category;
    document.getElementById('txn-date').value = txn.date;
    document.getElementById('txn-note').value = txn.note || '';
    document.getElementById('txn-payment').value = txn.paymentMethod || '';
  } else {
    els.transactionForm.reset();
    document.getElementById('txn-id').value = '';
    document.getElementById('txn-date').value = getTodayDateString();
  }

  openModalWithTrap(els.transactionModal);
  // Focus trap start (basic)
  document.getElementById('txn-amount').focus();
}

function handleTransactionSubmit(e) {
  e.preventDefault();
  
  const id = document.getElementById('txn-id').value;
  const amount = parseFloat(document.getElementById('txn-amount').value);
  const type = document.getElementById('txn-type').value;
  const category = document.getElementById('txn-category').value.trim();
  const date = document.getElementById('txn-date').value;
  
  if (!amount || amount <= 0 || !category || !date || !type) {
    showToast('Please fill out all required fields correctly.', 'error');
    return;
  }

  const txnData = {
    id: id || generateId(),
    type,
    amount,
    category,
    date,
    note: document.getElementById('txn-note').value.trim(),
    paymentMethod: document.getElementById('txn-payment').value.trim(),
  };

  if (id) {
    storage.updateTransaction(txnData);
    showToast('Transaction updated');
  } else {
    storage.addTransaction(txnData);
    showToast('Transaction added');
  }

  state.transactions = storage.getTransactions();
  closeModal(els.transactionModal);
  renderAll();
}

// Delete & Undo Logic
function handleDeleteTransaction(txn) {
  // Optimistic UI update
  state.transactions = state.transactions.filter(t => t.id !== txn.id);
  storage.deleteTransaction(txn.id);
  renderAll();

  // Setup Undo
  if (state.undoTimeout) clearTimeout(state.undoTimeout);
  state.undoAction = txn;
  
  showToast('Transaction deleted', 'default', {
    label: 'Undo',
    onClick: () => {
      // Restore
      if (state.undoAction) {
        storage.addTransaction(state.undoAction);
        state.transactions = storage.getTransactions();
        renderAll();
        showToast('Transaction restored');
        state.undoAction = null;
      }
    }
  }, 5000);
  
  state.undoTimeout = setTimeout(() => {
    state.undoAction = null;
  }, 5000);
}

// Settings Logic
function openSettingsModal() {
  els.setCurrency.value = state.settings.currency || '₹';
  els.setBudget.value = state.settings.budget || 0;
  openModalWithTrap(els.settingsModal);
}

function saveSettings() {
  const newSettings = {
    currency: els.setCurrency.value.trim() || '₹',
    budget: parseFloat(els.setBudget.value) || 0
  };
  storage.updateSettings(newSettings);
  state.settings = newSettings;
  renderAll();
}

// Data Tools
function exportToCSV() {
  if (state.transactions.length === 0) {
    showToast('No data to export');
    return;
  }
  
  const headers = ['ID', 'Date', 'Type', 'Category', 'Amount', 'Note', 'Payment Method', 'Created At'];
  const rows = state.transactions.map(t => [
    t.id,
    t.date,
    t.type,
    `"${t.category.replace(/"/g, '""')}"`,
    t.amount,
    `"${(t.note || '').replace(/"/g, '""')}"`,
    `"${(t.paymentMethod || '').replace(/"/g, '""')}"`,
    t.createdAt
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `expenses_${getTodayDateString()}.csv`);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function importFromJSON(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    const content = evt.target.result;
    const success = storage.importData(content);
    if (success) {
      state.transactions = storage.getTransactions();
      state.settings = storage.getSettings();
      renderAll();
      showToast('Data imported successfully');
    } else {
      showToast('Failed to import data. Invalid format.', 'error');
    }
  };
  reader.readAsText(file);
  e.target.value = ''; // Reset input
}

function handleResetData() {
  if (confirm('Are you sure you want to delete all data? This cannot be undone.')) {
    storage.resetData();
    state.transactions = storage.getTransactions();
    state.settings = storage.getSettings();
    renderAll();
    showToast('All data has been reset');
    closeModal(els.settingsModal);
  }
}

// UI Helpers
function closeModal(modalElement) {
  modalElement.classList.remove('active');
  // Return focus to trigger button if needed, but for simplicity just remove trap
  document.removeEventListener('keydown', handleFocusTrap);
}

let currentModal = null;
function handleFocusTrap(e) {
  if (e.key !== 'Tab' || !currentModal) return;
  const focusable = currentModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (focusable.length === 0) return;
  
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (e.shiftKey) {
    if (document.activeElement === first) {
      last.focus();
      e.preventDefault();
    }
  } else {
    if (document.activeElement === last) {
      first.focus();
      e.preventDefault();
    }
  }
}

function openModalWithTrap(modalElement) {
  currentModal = modalElement;
  modalElement.classList.add('active');
  document.addEventListener('keydown', handleFocusTrap);
}

function showToast(message, type = 'default', action = null, duration = 3000) {
  const toast = document.createElement('div');
  toast.className = `toast`;
  if (type === 'error') toast.style.borderLeft = '4px solid var(--color-error)';
  
  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  if (action) {
    const btn = document.createElement('button');
    btn.className = 'toast-action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
      action.onClick();
      toast.remove();
    });
    toast.appendChild(btn);
  }

  els.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Bootstrap
document.addEventListener('DOMContentLoaded', init);
