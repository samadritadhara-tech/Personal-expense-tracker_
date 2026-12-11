// --- CONFIGURATION ---
// Use the API base that points to the /expenses resource (no trailing slash needed)
const API_BASE_URL = 'https://s5cmlk7u0e.execute-api.eu-north-1.amazonaws.com/prod/expenses';

// --- DOM ELEMENTS ---
const expenseForm = document.getElementById("expense-form");
const expenseListBody = document.getElementById("expense-list");
const totalAmountSpan = document.getElementById("total-amount");
const submitBtn = document.getElementById("submit-btn");

let isEditing = false;
let expenseToEdit = {}; // Holds the full item data for Update/Delete

// --- CORE FUNCTIONS ---

/**
 * Robustly normalize the API result into an array of expense objects.
 */
function normalizeExpensesResponse(data) {
    if (!data) return [];

    if (typeof data === 'object' && data.body) {
        try {
            const parsed = JSON.parse(data.body);
            return normalizeExpensesResponse(parsed);
        } catch (err) {
            console.warn('Could not parse data.body as JSON', err);
            return [];
        }
    }

    if (Array.isArray(data)) return data;
    if (data.Items && Array.isArray(data.Items)) return data.Items;
    if (data.expenses && Array.isArray(data.expenses)) return data.expenses;
    if (data.Expenses && Array.isArray(data.Expenses)) return data.Expenses;

    const keys = Object.keys(data || {});
    for (const k of keys) {
        if (Array.isArray(data[k])) return data[k];
    }

    console.warn('normalizeExpensesResponse: unrecognized response shape', data);
    return [];
}

/**
 * GET: Fetches all expenses from DynamoDB via Lambda/API Gateway.
 */
async function fetchAndRenderExpenses() {
    try {
        const response = await fetch(API_BASE_URL, { method: 'GET', headers: { 'Accept': 'application/json' } });

        if (!response.ok) {
            let text = await response.text();
            console.error('GET /expenses response not ok', response.status, text);
            throw new Error(`Failed to fetch expenses (status ${response.status}). Check console.`);
        }

        let data;
        try {
            data = await response.json();
        } catch (err) {
            const txt = await response.text();
            try { data = JSON.parse(txt); } catch { data = txt; }
        }

        const expenses = normalizeExpensesResponse(data);
        displayExpenses(expenses);
        updateTotalAmount(expenses);

    } catch (error) {
        console.error('Error fetching expenses:', error);
        expenseListBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Error loading expenses. Check console.</td></tr>';
        totalAmountSpan.textContent = '0.00';
    }
}

/**
 * POST/PUT: Handles form submission for both Add (POST) and Update (PUT).
 */
expenseForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const newExpenseData = {
        Name: document.getElementById("expense-name").value.trim(),
        Amount: parseFloat(document.getElementById("expense-amount").value),
        Category: document.getElementById("expense-category").value,
        Date: document.getElementById("expense-date").value
    };

    if (!newExpenseData.Name || isNaN(newExpenseData.Amount) || newExpenseData.Amount <= 0 || !newExpenseData.Category || !newExpenseData.Date) {
        alert("Please fill all fields correctly.");
        return;
    }

    submitBtn.disabled = true;

    if (isEditing) {
        // --- PUT (Update) LOGIC ---
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Updating...';

        // Build update payload that the Lambda expects (body-style PUT)
        const updatePayload = {
            Name: newExpenseData.Name,
            Amount: newExpenseData.Amount,
            Category: newExpenseData.Category,
            // required by Lambda when using body-style PUT
            ExpenseId: expenseToEdit.ExpenseId || expenseToEdit.id || expenseToEdit.ID || "",
            OldDate: expenseToEdit.Date || expenseToEdit.date || expenseToEdit.OldDate || ""
        };

        if (!updatePayload.ExpenseId || !updatePayload.OldDate) {
            console.error('Missing ExpenseId or OldDate on expenseToEdit:', expenseToEdit);
            alert('Cannot update: missing ExpenseId or Date. Open Console for details.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Update Expense';
            return;
        }

        try {
            console.log('PUT payload:', updatePayload);
            const response = await fetch(API_BASE_URL, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatePayload)
            });

            if (response.ok) {
                alert('Expense updated successfully!');
                resetFormState();
                await fetchAndRenderExpenses();
            } else {
                let result;
                try { result = await response.json(); } catch { result = await response.text(); }
                console.error('Update failed:', response.status, result);
                throw new Error(result?.message || `Failed to update (status ${response.status}).`);
            }
        } catch (error) {
            console.error('Error updating expense:', error);
            alert(`Failed to update expense: ${error.message}`);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Update Expense';
        }

    } else {
        // --- POST (Create) LOGIC ---
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Adding...';

        try {
            const response = await fetch(API_BASE_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newExpenseData)
            });

            if (response.ok) {
                alert('Expense added successfully!');
                expenseForm.reset();
                document.getElementById("expense-category").selectedIndex = 0;
                await fetchAndRenderExpenses();
            } else {
                let result;
                try { result = await response.json(); } catch { result = await response.text(); }
                console.error('Add failed:', response.status, result);
                throw new Error(result?.message || `Failed to add expense (status ${response.status}).`);
            }

        } catch (error) {
            console.error('Error adding expense:', error);
            alert(`Failed to add expense: ${error.message}`);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Add Expense';
        }
    }
});

/**
 * DELETE: Sends a DELETE request to remove an item.
 */
async function deleteExpense(expenseId, date) {
    if (!confirm('Are you sure you want to delete this expense?')) {
        return;
    }

    const deleteUrl = `${API_BASE_URL}/${encodeURIComponent(expenseId)}/${encodeURIComponent(date)}`;

    try {
        const response = await fetch(deleteUrl, { method: 'DELETE' });

        if (response.ok) {
            alert('Expense deleted successfully!');
            await fetchAndRenderExpenses();
        } else {
            let result;
            try { result = await response.json(); } catch { result = await response.text(); }
            console.error('Delete failed:', response.status, result);
            throw new Error(result?.message || `Failed to delete expense (status ${response.status}).`);
        }

    } catch (error) {
        console.error('Error deleting expense:', error);
        alert(`Failed to delete expense: ${error.message}`);
    }
}

// --- UTILITY / DISPLAY FUNCTIONS ---

/**
 * Render the table rows and attach safe event listeners for Edit/Delete.
 */
function displayExpenses(list) {
    expenseListBody.innerHTML = "";

    if (!list || list.length === 0) {
        expenseListBody.innerHTML = '<tr><td colspan="5" class="text-center">No expenses recorded yet.</td></tr>';
        return;
    }

    list.forEach((expense) => {
        const row = document.createElement("tr");

        const name = expense.Name || expense.name || expense.expenseName || '';
        const amount = parseFloat(expense.Amount || expense.amount || 0) || 0;
        const category = expense.Category || expense.category || '';
        const date = expense.Date || expense.date || '';

        row.innerHTML = `
            <td>${escapeHtml(name)}</td>
            <td>₹${amount.toFixed(2)}</td>
            <td>${escapeHtml(category)}</td>
            <td>${escapeHtml(date)}</td>
            <td class="text-center">
                <button class="btn btn-sm btn-outline-info me-2 edit-btn">
                    <i class="bi bi-pencil"></i> Edit
                </button>
                <button class="btn btn-sm btn-outline-danger delete-btn">
                    <i class="bi bi-trash"></i> Delete
                </button>
            </td>
        `;

        // Store the full expense object on the edit button safely
        const editBtn = row.querySelector('.edit-btn');
        const deleteBtn = row.querySelector('.delete-btn');

        // attach full expense via dataset (stringified)
        editBtn.dataset.expense = JSON.stringify(expense);

        editBtn.addEventListener('click', function () {
            try {
                const exp = JSON.parse(this.dataset.expense);
                fillFormForEdit(exp);
            } catch (err) {
                console.error('Failed to parse expense data for edit:', err, this.dataset.expense);
            }
        });

        // delete handler
        deleteBtn.addEventListener('click', function () {
            deleteExpense(expense.ExpenseId || expense.id || '', date);
        });

        expenseListBody.appendChild(row);
    });
}

/**
 * Update total amount display.
 */
function updateTotalAmount(list) {
    const total = (list || []).reduce((sum, exp) => {
        const amt = parseFloat(exp.Amount || exp.amount || 0) || 0;
        return sum + amt;
    }, 0);
    totalAmountSpan.textContent = total.toFixed(2);
}

/**
 * Fill the form for editing an expense.
 */
function fillFormForEdit(expense) {
    // Accept object directly
    expenseToEdit = expense || {};
    isEditing = true;

    document.getElementById("expense-name").value = expense.Name || expense.name || '';
    document.getElementById("expense-amount").value = expense.Amount || expense.amount || '';
    document.getElementById("expense-category").value = expense.Category || expense.category || '';
    document.getElementById("expense-date").value = expense.Date || expense.date || '';

    submitBtn.textContent = 'Update Expense';
    submitBtn.classList.remove('btn-primary');
    submitBtn.classList.add('btn-success');

    // scroll to form (optional, nicer UX)
    document.getElementById("expense-name").scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Reset the form and editing state.
 */
function resetFormState() {
    expenseForm.reset();
    document.getElementById("expense-category").selectedIndex = 0;
    isEditing = false;
    expenseToEdit = {};
    submitBtn.textContent = 'Add Expense';
    submitBtn.classList.remove('btn-success');
    submitBtn.classList.add('btn-primary');
}

// small helper to avoid XSS when injecting simple text into innerHTML
function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', fetchAndRenderExpenses);
