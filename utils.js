// utils.js

/**
 * Generate a UUID v4 string
 * @returns {string}
 */
export function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Format a number as currency
 * @param {number} amount 
 * @param {string} currencySymbol 
 * @returns {string}
 */
export function formatCurrency(amount, currencySymbol = '₹') {
  // Using Intl.NumberFormat for proper comma separation (e.g. Indian numbering system or standard)
  const formatter = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  // If amount is negative, format it like -₹10.00 instead of ₹-10.00
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const formattedNumber = formatter.format(absAmount);
  return `${isNegative ? '-' : ''}${currencySymbol}${formattedNumber}`;
}

/**
 * Basic HTML sanitization to prevent XSS
 * @param {string} str 
 * @returns {string}
 */
export function sanitizeHTML(str) {
  if (!str) return '';
  const temp = document.createElement('div');
  temp.textContent = str;
  return temp.innerHTML;
}

/**
 * Get current date in YYYY-MM-DD format
 * @returns {string}
 */
export function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format a YYYY-MM-DD string into a readable format e.g., "12 May 2024"
 * @param {string} dateString 
 * @returns {string}
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  const date = new Date(dateString);
  // fix timezone offset issues by using UTC parts if needed, 
  // but for simplicity and offline use local parsing is usually fine.
  // Actually, new Date("YYYY-MM-DD") parses as UTC. Let's force it to local
  const [year, month, day] = dateString.split('-');
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString(undefined, options);
}

/**
 * Get start and end date for a given month string "YYYY-MM"
 * @param {string} monthString 
 */
export function getMonthRange(monthString) {
  const [year, month] = monthString.split('-');
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0); // last day of month
  
  const formatDateStr = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  
  return {
    start: formatDateStr(start),
    end: formatDateStr(end)
  };
}
