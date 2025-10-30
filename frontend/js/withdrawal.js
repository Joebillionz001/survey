document.addEventListener('DOMContentLoaded', async () => {
    // Protect this page
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
        alert('You must be logged in to view this page.');
        window.location.href = 'login.html';
        return;
    }

    // --- Sidebar & Shared Elements Logic ---
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const logoutBtn = document.getElementById('logoutBtn');
    const userAvatar = document.getElementById('userAvatar');
    const userName = document.getElementById('userName');
    const userStats = document.getElementById('userStats');

    if (mobileMenuBtn && sidebar && sidebarOverlay) {
        mobileMenuBtn.addEventListener('click', () => sidebar.classList.toggle('visible'));
        sidebarOverlay.addEventListener('click', () => sidebar.classList.remove('visible'));
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', (event) => {
            event.preventDefault();
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
        });
    }

    // --- Page Specific Logic ---
    const availableBalanceEl = document.getElementById('available-balance');
    const withdrawalForm = document.getElementById('withdrawal-form');
    const historyBody = document.getElementById('withdrawal-history-body');
    let currentUserProfile = null;

    function renderWithdrawalForm() {
        withdrawalForm.innerHTML = `
            <div id="withdrawal-error-message" class="error-message" style="display: none;"></div>
            <div class="form-group">
                <label for="withdrawal-amount">Amount (₦)</label>
                <input type="number" id="withdrawal-amount" name="amount" min="1000" step="100" placeholder="e.g., 5000" required>
                <small>Minimum withdrawal amount is ₦1000.</small>
            </div>
            <div class="form-group">
                <label for="withdrawal-method">Withdrawal Method</label>
                <select id="withdrawal-method" name="method" required>
                    <option value="">-- Select Method --</option>
                    <option value="bank_transfer">Bank Transfer (Nigeria)</option>
                </select>
            </div>
            <div id="bank-details-container" class="form-group" style="display: none;">
                <label for="bank-name">Bank Name</label>
                <input type="text" id="bank-name" placeholder="e.g., Guaranty Trust Bank">
                <label for="account-number">Account Number</label>
                <input type="text" id="account-number" placeholder="e.g., 0123456789">
                <label for="account-name">Account Name</label>
                <input type="text" id="account-name" placeholder="e.g., John Doe">
            </div>
            <button type="submit" class="btn btn-primary">Request Withdrawal</button>
        `;

        const methodSelect = document.getElementById('withdrawal-method');
        const bankDetailsContainer = document.getElementById('bank-details-container');
        methodSelect.addEventListener('change', () => {
            bankDetailsContainer.style.display = methodSelect.value === 'bank_transfer' ? 'block' : 'none';
        });

        withdrawalForm.addEventListener('submit', handleWithdrawalRequest);
    }

    async function handleWithdrawalRequest(e) {
        e.preventDefault();
        const errorDiv = document.getElementById('withdrawal-error-message');
        errorDiv.style.display = 'none';

        const amount = parseFloat(document.getElementById('withdrawal-amount').value);
        const method = document.getElementById('withdrawal-method').value;

        if (!method) {
            errorDiv.textContent = 'Please select a withdrawal method.';
            errorDiv.style.display = 'block';
            return;
        }

        let details = {};
        if (method === 'bank_transfer') {
            details = {
                bankName: document.getElementById('bank-name').value,
                accountNumber: document.getElementById('account-number').value,
                accountName: document.getElementById('account-name').value,
            };
            if (!details.bankName || !details.accountNumber || !details.accountName) {
                errorDiv.textContent = 'Please fill in all bank details.';
                errorDiv.style.display = 'block';
                return;
            }
        }

        try {
            const response = await api.requestWithdrawal(amount, method, details);
            alert(response.message);
            withdrawalForm.reset();
            loadPageData(); // Reload all data
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.style.display = 'block';
        }
    }

    function renderHistory(history) {
        historyBody.innerHTML = '';
        if (history.length === 0) {
            historyBody.innerHTML = '<tr><td colspan="4">No withdrawal history found.</td></tr>';
            return;
        }

        history.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${new Date(item.createdAt).toLocaleDateString()}</td>
                <td>₦${item.amount.toFixed(2)}</td>
                <td>${item.method.replace('_', ' ')}</td>
                <td><span class="survey-status status-${item.status}">${item.status}</span></td>
            `;
            historyBody.appendChild(tr);
        });
    }

    async function loadPageData() {
        try {
            // Fetch user profile and history in parallel
            const [profile, history] = await Promise.all([
                api.getUserProfile(),
                api.getWithdrawalHistory()
            ]);

            currentUserProfile = profile;

            // Populate sidebar
            userAvatar.src = currentUserProfile.avatarUrl;
            userName.textContent = currentUserProfile.fullName;
            userStats.textContent = `Earnings: ₦${currentUserProfile.earnings.toFixed(2)} | Surveys: ${currentUserProfile.surveysTaken}`;

            // Populate page content
            availableBalanceEl.textContent = `₦${currentUserProfile.earnings.toFixed(2)}`;
            renderHistory(history);

        } catch (error) {
            console.error('Failed to load withdrawal page data:', error);
            document.querySelector('.main').innerHTML = '<div class="card error-message"><p>Could not load page data. Please try again.</p></div>';
        }
    }

    // Initial Load
    renderWithdrawalForm();
    loadPageData();
});