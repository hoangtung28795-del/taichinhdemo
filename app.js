// Constants & Config
const CATEGORIES = {
    expense: [
        { id: 'food', name: 'Ăn uống', icon: 'fa-utensils' },
        { id: 'transport', name: 'Di chuyển', icon: 'fa-car' },
        { id: 'shopping', name: 'Mua sắm', icon: 'fa-bag-shopping' },
        { id: 'bills', name: 'Hóa đơn', icon: 'fa-file-invoice-dollar' },
        { id: 'entertainment', name: 'Giải trí', icon: 'fa-film' },
        { id: 'health', name: 'Sức khỏe', icon: 'fa-notes-medical' },
        { id: 'family', name: 'Gia đình', icon: 'fa-house' },
        { id: 'other_expense', name: 'Khác', icon: 'fa-ellipsis' }
    ],
    income: [
        { id: 'salary', name: 'Tiền lương', icon: 'fa-money-check-dollar' },
        { id: 'bonus', name: 'Tiền thưởng', icon: 'fa-gift' },
        { id: 'investment', name: 'Đầu tư', icon: 'fa-chart-line' },
        { id: 'other_income', name: 'Khác', icon: 'fa-ellipsis' }
    ]
};

// State
let transactions = JSON.parse(localStorage.getItem('family_finance_transactions')) || [];
let currentTheme = localStorage.getItem('family_finance_theme') || 'dark';

// DOM Elements
const form = document.getElementById('transaction-form');
const typeInputs = document.querySelectorAll('input[name="type"]');
const categorySelect = document.getElementById('category');
const dateInput = document.getElementById('date');
const transactionList = document.getElementById('transaction-list');
const emptyState = document.getElementById('empty-state');
const clearAllBtn = document.getElementById('clear-all');

const totalBalanceEl = document.getElementById('total-balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');

const themeToggleBtn = document.getElementById('theme-toggle');

// Tab Elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const reportMonthInput = document.getElementById('report-month');

// Initialize
function init() {
    // Set default date to today
    dateInput.valueAsDate = new Date();
    
    // Setup theme
    if (currentTheme === 'light') {
        document.body.classList.remove('dark-theme');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    } else {
        document.body.classList.add('dark-theme');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }

    // Populate categories
    populateCategories('expense');

    // Event Listeners
    typeInputs.forEach(input => {
        input.addEventListener('change', (e) => {
            populateCategories(e.target.value);
        });
    });

    form.addEventListener('submit', handleAddTransaction);
    clearAllBtn.addEventListener('click', handleClearAll);
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Setup Tabs
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Set default report month
    const now = new Date();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    reportMonthInput.value = `${now.getFullYear()}-${month}`;
    reportMonthInput.addEventListener('change', () => {
        window.dispatchEvent(new CustomEvent('reportMonthChanged', { detail: { month: reportMonthInput.value, transactions: transactions } }));
    });

    // Initial render
    updateUI();
}

// Switch Tab
function switchTab(tabId) {
    tabBtns.forEach(btn => {
        if (btn.dataset.tab === tabId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    tabContents.forEach(content => {
        if (content.id === tabId) {
            content.style.display = 'block';
        } else {
            content.style.display = 'none';
        }
    });
    
    if(tabId === 'reports-tab') {
        window.dispatchEvent(new CustomEvent('reportMonthChanged', { detail: { month: reportMonthInput.value, transactions: transactions } }));
    }
}

// Format Currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

// Populate Categories Select
function populateCategories(type) {
    categorySelect.innerHTML = '';
    CATEGORIES[type].forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        categorySelect.appendChild(option);
    });
}

// Toggle Theme
function toggleTheme() {
    if (document.body.classList.contains('dark-theme')) {
        document.body.classList.remove('dark-theme');
        currentTheme = 'light';
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    } else {
        document.body.classList.add('dark-theme');
        currentTheme = 'dark';
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
    localStorage.setItem('family_finance_theme', currentTheme);
    
    // Dispatch event to update chart colors
    window.dispatchEvent(new Event('themeChanged'));
}

// Add Transaction
function handleAddTransaction(e) {
    e.preventDefault();

    const type = document.querySelector('input[name="type"]:checked').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const categoryId = document.getElementById('category').value;
    const date = document.getElementById('date').value;
    const description = document.getElementById('description').value;

    if (!amount || amount <= 0) {
        alert('Vui lòng nhập số tiền hợp lệ!');
        return;
    }

    const transaction = {
        id: generateID(),
        type,
        amount,
        categoryId,
        date,
        description: description || CATEGORIES[type].find(c => c.id === categoryId).name
    };

    transactions.unshift(transaction); // Add to beginning
    
    saveToLocalStorage();
    updateUI();
    
    // Reset form inputs except date
    document.getElementById('amount').value = '';
    document.getElementById('description').value = '';
}

// Generate Random ID
function generateID() {
    return Math.floor(Math.random() * 100000000).toString(16);
}

// Delete Transaction
function deleteTransaction(id) {
    if (confirm('Bạn có chắc chắn muốn xóa giao dịch này?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveToLocalStorage();
        updateUI();
    }
}

// Clear All
function handleClearAll() {
    if (transactions.length === 0) return;
    if (confirm('CẢNH BÁO: Bạn sẽ xóa toàn bộ lịch sử giao dịch. Bạn có chắc chắn?')) {
        transactions = [];
        saveToLocalStorage();
        updateUI();
    }
}

// Save to LocalStorage
function saveToLocalStorage() {
    localStorage.setItem('family_finance_transactions', JSON.stringify(transactions));
}

// Update UI (Dashboard + List + Chart)
function updateUI() {
    // 1. Update List
    transactionList.innerHTML = '';
    
    if (transactions.length === 0) {
        emptyState.style.display = 'flex';
        transactionList.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        transactionList.style.display = 'flex';
        
        transactions.forEach(transaction => {
            const cat = CATEGORIES[transaction.type].find(c => c.id === transaction.categoryId) || { name: 'Khác', icon: 'fa-circle' };
            const sign = transaction.type === 'income' ? '+' : '-';
            const li = document.createElement('li');
            li.classList.add('transaction-item');
            
            li.innerHTML = `
                <div class="t-info">
                    <div class="t-icon ${transaction.type}">
                        <i class="fa-solid ${cat.icon}"></i>
                    </div>
                    <div class="t-details">
                        <h4>${cat.name}</h4>
                        <p>${new Date(transaction.date).toLocaleDateString('vi-VN')} ${transaction.description !== cat.name ? '- ' + transaction.description : ''}</p>
                    </div>
                </div>
                <div class="t-amount">
                    <span class="${transaction.type}">${sign}${formatCurrency(transaction.amount)}</span>
                    <button class="btn-delete" onclick="deleteTransaction('${transaction.id}')">
                        <i class="fa-solid fa-trash"></i> Xóa
                    </button>
                </div>
            `;
            transactionList.appendChild(li);
        });
    }

    // 2. Update Dashboard
    const amounts = transactions.map(transaction => {
        return transaction.type === 'income' ? transaction.amount : -transaction.amount;
    });

    const total = amounts.reduce((acc, item) => (acc += item), 0);
    
    const income = transactions
        .filter(item => item.type === 'income')
        .reduce((acc, item) => (acc += item.amount), 0);

    const expense = transactions
        .filter(item => item.type === 'expense')
        .reduce((acc, item) => (acc += item.amount), 0);

    totalBalanceEl.innerText = formatCurrency(total);
    totalIncomeEl.innerText = formatCurrency(income);
    totalExpenseEl.innerText = formatCurrency(expense);

    // Update colors based on balance
    if (total < 0) {
        totalBalanceEl.style.color = '#fca5a5'; // Red-ish
    } else {
        totalBalanceEl.style.color = 'white';
    }

    // 3. Trigger Chart Update (handled in chart-config.js via custom event)
    window.dispatchEvent(new CustomEvent('transactionsUpdated', { detail: transactions }));
    if(reportMonthInput) {
        window.dispatchEvent(new CustomEvent('reportMonthChanged', { detail: { month: reportMonthInput.value, transactions: transactions } }));
    }
}

// Run app
document.addEventListener('DOMContentLoaded', init);
