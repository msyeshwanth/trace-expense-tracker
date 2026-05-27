# Trace - Expense Tracker

<div align="center">
  <h3>Track your spending safely and offline.</h3>
</div>

Trace is a privacy-first, local-only expense tracker built purely with vanilla HTML, CSS, and JavaScript. No build steps, no backend, no dependencies. Track your spending safely and offline. Your data is stored entirely locally in your browser using `localStorage`.

## 🌟 Key Features

- **Local & Private**: 100% of your data stays on your device. No servers, no tracking.
- **Dashboard & Analytics**: View monthly summaries, net balance, and top spending categories at a glance.
- **Budgeting**: Set a monthly budget and get visual warnings when you approach or exceed your limits.
- **Full Transactions Management**: Easily add, edit, and delete transactions. Includes a 5-second undo feature for accidental deletions.
- **Advanced Filtering**: Sort by date or amount, filter by category or type (Income/Expense), and search notes.
- **Data Portability**: Export your transactions to a CSV file for spreadsheet analysis, or backup and restore via JSON.
- **Accessible & Responsive**: Built mobile-first, fully keyboard navigable, and respects user motion preferences.

## 🚀 How to Run

Because Trace is a zero-dependency static web application, running it is incredibly simple.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/trace-expense-tracker.git
   cd trace-expense-tracker
   ```
2. **Serve the application:**
   Due to ES6 module usage (`type="module"`), the app needs to be served via a local web server to avoid CORS restrictions in modern browsers.
   - **Using npx (Node.js):** `npx serve`
   - **Using Python:** `python -m http.server 8000`
   - **Using VS Code:** Install the "Live Server" extension and click "Go Live".
3. **Open in Browser:** Navigate to `http://localhost:8000` (or the port provided by your server).

## 🗄️ Data Schema & Storage

Data is stored in your browser's `localStorage` under the key: `expenseTracker:data`. The application uses a versioned schema to allow for safe future data migrations.

**Current Schema (Version 1):**
```json
{
  "version": 1,
  "settings": {
    "currency": "₹",
    "budget": 0
  },
  "transactions": [
    {
      "id": "uuid-string",
      "type": "expense",
      "amount": 150.50,
      "category": "Food",
      "date": "2024-05-12",
      "note": "Lunch",
      "paymentMethod": "Card",
      "createdAt": "2024-05-12T10:00:00Z",
      "updatedAt": "2024-05-12T10:00:00Z"
    }
  ]
}
```

## 🛠️ Technology Stack

- **HTML5**: Semantic and accessible markup.
- **CSS3**: Vanilla CSS with custom properties (variables) for a sleek, dark-themed design system.
- **JavaScript (ES2020+)**: Modular, vanilla JS handling state management, DOM manipulation, and local storage without the overhead of frameworks like React or Vue.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Feel free to check the issues page on the repository.

## 📄 License

This project is open-source and available under the MIT License.
