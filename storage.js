// storage.js

const STORAGE_KEY = 'expenseTracker:data';
const CURRENT_VERSION = 1;

const defaultData = {
  version: CURRENT_VERSION,
  settings: {
    currency: '₹',
    budget: 0
  },
  transactions: []
};

/**
 * Load data from localStorage
 */
function loadData() {
  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) {
      return { ...defaultData };
    }
    const data = JSON.parse(rawData);
    return migrate(data);
  } catch (error) {
    console.error("Failed to load or parse data from localStorage:", error);
    // Defensive coding: return default if corrupted, but don't overwrite immediately
    return { ...defaultData };
  }
}

/**
 * Save data to localStorage
 * @param {Object} data 
 */
function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Failed to save data to localStorage:", error);
  }
}

/**
 * Migrate data to current version
 * @param {Object} data 
 */
function migrate(data) {
  if (!data.version) {
    // If no version, assume pre-V1 and adapt
    data = {
      version: 1,
      settings: defaultData.settings,
      transactions: Array.isArray(data) ? data : [] // if old data was just an array
    };
  }

  // Future migrations can be chained here:
  // if (data.version === 1) {
  //   data = migrateV1toV2(data);
  // }

  return data;
}

export const storage = {
  getSettings() {
    return loadData().settings;
  },

  updateSettings(newSettings) {
    const data = loadData();
    data.settings = { ...data.settings, ...newSettings };
    saveData(data);
  },

  getTransactions() {
    return loadData().transactions;
  },

  addTransaction(transaction) {
    const data = loadData();
    const newTxn = {
      ...transaction,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    data.transactions.push(newTxn);
    saveData(data);
    return newTxn;
  },

  updateTransaction(updatedTxn) {
    const data = loadData();
    const index = data.transactions.findIndex(t => t.id === updatedTxn.id);
    if (index !== -1) {
      data.transactions[index] = {
        ...updatedTxn,
        updatedAt: new Date().toISOString()
      };
      saveData(data);
    }
  },

  deleteTransaction(id) {
    const data = loadData();
    data.transactions = data.transactions.filter(t => t.id !== id);
    saveData(data);
  },

  resetData() {
    saveData({ ...defaultData });
  },

  importData(jsonData) {
    try {
      const parsed = JSON.parse(jsonData);
      // Validate schema minimally
      if (parsed.version && Array.isArray(parsed.transactions) && parsed.settings) {
        saveData(migrate(parsed));
        return true;
      } else {
        throw new Error("Invalid schema");
      }
    } catch (e) {
      console.error("Import failed", e);
      return false;
    }
  }
};
