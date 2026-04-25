let expenseChartInstance = null;
let barChartInstance = null;
let reportDoughnutInstance = null;

// Chart Colors
const chartColors = [
    '#ef4444', '#f97316', '#eab308', '#22c55e', 
    '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
];

window.addEventListener('transactionsUpdated', (e) => {
    updateChart(e.detail);
});

window.addEventListener('reportMonthChanged', (e) => {
    const { month, transactions } = e.detail;
    updateReportTab(month, transactions);
});

window.addEventListener('themeChanged', () => {
    const isDark = document.body.classList.contains('dark-theme');
    const color = isDark ? '#f8fafc' : '#0f172a';
    
    if (expenseChartInstance && expenseChartInstance.options.plugins.legend) {
        expenseChartInstance.options.plugins.legend.labels.color = color;
        expenseChartInstance.update();
    }
    if (barChartInstance && barChartInstance.options.plugins.legend) {
        barChartInstance.options.plugins.legend.labels.color = color;
        barChartInstance.options.scales.x.ticks.color = color;
        barChartInstance.options.scales.y.ticks.color = color;
        barChartInstance.update();
    }
    if (reportDoughnutInstance && reportDoughnutInstance.options.plugins.legend) {
        reportDoughnutInstance.options.plugins.legend.labels.color = color;
        reportDoughnutInstance.update();
    }
});

function getChartColors() {
    const isDark = document.body.classList.contains('dark-theme');
    return {
        text: isDark ? '#f8fafc' : '#0f172a',
        grid: isDark ? '#334155' : '#e2e8f0',
        bg: isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)',
        border: isDark ? '#1e293b' : '#ffffff'
    };
}

// Update Dashboard Chart
function updateChart(transactions) {
    const ctx = document.getElementById('expenseChart');
    if (!ctx) return;
    
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    const expenses = transactions.filter(t => {
        const tDate = new Date(t.date);
        return t.type === 'expense' && tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear;
    });

    drawDoughnutChart(ctx, expenses, expenseChartInstance, (instance) => { expenseChartInstance = instance; });
}

// Update Reports Tab
function updateReportTab(monthStr, transactions) {
    if (!monthStr) return;
    
    const [year, month] = monthStr.split('-').map(Number);
    
    const filtered = transactions.filter(t => {
        const tDate = new Date(t.date);
        return tDate.getFullYear() === year && (tDate.getMonth() + 1) === month;
    });
    
    // Calculate summaries
    let tIncome = 0;
    let tExpense = 0;
    
    filtered.forEach(t => {
        if (t.type === 'income') tIncome += t.amount;
        else tExpense += t.amount;
    });
    
    document.getElementById('report-total-income').innerText = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(tIncome);
    document.getElementById('report-total-expense').innerText = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(tExpense);
    document.getElementById('report-balance').innerText = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(tIncome - tExpense);
    
    // Draw Bar Chart
    const barCtx = document.getElementById('barChart');
    if (barCtx) {
        if (barChartInstance) barChartInstance.destroy();
        const colors = getChartColors();
        barChartInstance = new Chart(barCtx, {
            type: 'bar',
            data: {
                labels: ['Thu vs Chi'],
                datasets: [
                    {
                        label: 'Tổng Thu',
                        data: [tIncome],
                        backgroundColor: '#10b981',
                        borderRadius: 6
                    },
                    {
                        label: 'Tổng Chi',
                        data: [tExpense],
                        backgroundColor: '#ef4444',
                        borderRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: colors.text, font: { family: "'Inter', sans-serif" } } },
                    tooltip: {
                        backgroundColor: colors.bg,
                        titleColor: colors.text,
                        bodyColor: colors.text,
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(context.raw);
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        grid: { color: colors.grid },
                        ticks: { color: colors.text, font: { family: "'Inter', sans-serif" } }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: colors.text, font: { family: "'Inter', sans-serif" } }
                    }
                }
            }
        });
    }

    // Draw Report Doughnut (Expenses only for the selected month)
    const dCtx = document.getElementById('reportDoughnutChart');
    if (dCtx) {
        const expenses = filtered.filter(t => t.type === 'expense');
        drawDoughnutChart(dCtx, expenses, reportDoughnutInstance, (instance) => { reportDoughnutInstance = instance; });
    }
}

// Helper to draw Doughnut chart
function drawDoughnutChart(ctx, expenses, chartInstance, setInstance) {
    if (chartInstance) chartInstance.destroy();
    
    const colors = getChartColors();
    const expenseByCategory = {};
    expenses.forEach(t => {
        // Find category name from globally defined CATEGORIES in app.js
        const catName = typeof CATEGORIES !== 'undefined' ? 
            (CATEGORIES.expense.find(c => c.id === t.categoryId)?.name || 'Khác') : 'Khác';
            
        expenseByCategory[catName] = (expenseByCategory[catName] || 0) + t.amount;
    });

    const labels = Object.keys(expenseByCategory);
    const data = Object.values(expenseByCategory);

    if (labels.length === 0) {
        setInstance(new Chart(ctx, {
            type: 'doughnut',
            data: { labels: ['Chưa có dữ liệu'], datasets: [{ data: [1], backgroundColor: [colors.grid], borderWidth: 0 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { tooltip: { enabled: false }, legend: { position: 'bottom', labels: { color: colors.text } } } }
        }));
        return;
    }

    setInstance(new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: chartColors.slice(0, labels.length),
                borderWidth: 2,
                borderColor: colors.border,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: { 
                    position: 'right', 
                    labels: { 
                        color: colors.text, 
                        usePointStyle: true,
                        font: { family: "'Inter', sans-serif", size: 12 }
                    } 
                },
                tooltip: {
                    backgroundColor: colors.bg,
                    titleColor: colors.text,
                    bodyColor: colors.text,
                    callbacks: {
                        label: function(context) {
                            return (context.label ? context.label + ': ' : '') + new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(context.raw);
                        }
                    }
                }
            }
        }
    }));
}
