document.addEventListener('DOMContentLoaded', async () => {
    // Protect this page
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
        alert('You must be logged in to view this page.');
        window.location.href = 'login.html';
        return; // Stop further execution
    }

    // --- Sidebar & Shared Elements Logic ---
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const logoutBtn = document.getElementById('logoutBtn');
    const userAvatar = document.getElementById('userAvatar');
    const userName = document.getElementById('userName');
    const userStats = document.getElementById('userStats');

    // Mobile menu functionality
    if (mobileMenuBtn && sidebar && sidebarOverlay) {
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.toggle('visible');
            sidebarOverlay.classList.toggle('visible');
        });
        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('visible');
            sidebarOverlay.classList.remove('visible');
        });
    }

    // Logout functionality
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (event) => {
            event.preventDefault();
            localStorage.removeItem('authToken');
            alert('You have been logged out.');
            window.location.href = 'login.html';
        });
    }

    // Populate user info in sidebar
    const userProfile = await api.getUserProfile();
    if (userProfile) {
        userAvatar.src = userProfile.avatarUrl;
        userName.textContent = userProfile.name;
        userStats.textContent = `Earnings: ₦${userProfile.earnings.toFixed(2)} | Surveys: ${userProfile.surveysTaken}`;
    }

    // --- Page Specific Logic ---
    const mySurveysList = document.getElementById('my-surveys-list');

    async function loadMySurveys() {
        mySurveysList.innerHTML = '<div class="spinner-container"><div class="spinner"></div></div>';

        try {
            const surveys = await api.getMySurveys();
            mySurveysList.innerHTML = ''; // Clear spinner

            if (surveys.length === 0) {
                mySurveysList.innerHTML = '<div class="card"><p>You have not created any surveys yet. <a href="enhanced-survey-builder.html">Create one now!</a></p></div>';
                return;
            }

            surveys.forEach(survey => {
                const li = document.createElement('li');
                li.classList.add('my-survey-item');
                li.dataset.surveyId = survey.id;

                const visibilityIcon = survey.visibility === 'unlisted'
                    ? '<i class="fas fa-link survey-visibility-icon" title="Unlisted"></i>'
                    : survey.visibility === 'private'
                        ? '<i class="fas fa-lock survey-visibility-icon" title="Private"></i>'
                        : survey.visibility === 'invite-only'
                            ? '<i class="fas fa-envelope survey-visibility-icon" title="Invite-Only"></i>'
                            : '';

                li.innerHTML = `
                    <div class="survey-info">
                        <h3 class="survey-title">${visibilityIcon} ${survey.title}</h3>
                        <span class="survey-status status-${survey.status.toLowerCase()}">${survey.status}</span>
                        <span class="survey-responses">${survey.responses} responses</span>
                    </div>
                    <div class="survey-actions">
                        <button class="btn-icon" title="Edit" data-action="edit"><i class="fas fa-edit"></i></button>
                        <button class="btn-icon" title="Analytics" data-action="analytics"><i class="fas fa-chart-bar"></i></button>
                        <button class="btn-icon btn-icon-danger" title="Delete" data-action="delete"><i class="fas fa-trash"></i></button>
                    </div>
                `;
                mySurveysList.appendChild(li);
            });
        } catch (error) {
            console.error('Failed to load surveys:', error);
            mySurveysList.innerHTML = '<div class="card error-message"><p>Could not load your surveys. Please try again later.</p></div>';
            if (error.message.includes('Token is not valid')) {
                window.location.href = 'login.html';
            }
        }
    }

    loadMySurveys();

    // Event delegation for survey actions
    mySurveysList.addEventListener('click', async (event) => {
        const actionButton = event.target.closest('.btn-icon');
        if (!actionButton) return;

        const surveyItem = actionButton.closest('.my-survey-item');
        const surveyId = surveyItem.dataset.surveyId;
        const action = actionButton.dataset.action;

        if (action === 'edit') {
            window.location.href = `enhanced-survey-builder.html?id=${surveyId}`;
        } else if (action === 'analytics') {
            window.location.href = `analytics-dashboard.html?id=${surveyId}`;
        } else if (action === 'delete') {
            if (confirm('Are you sure you want to delete this survey? This action cannot be undone.')) {
                try {
                    await api.deleteSurvey(surveyId);
                    alert('Survey deleted successfully!');
                    surveyItem.remove(); // Remove the item from the view
                } catch (error) {
                    console.error('Failed to delete survey:', error);
                    alert(`Error deleting survey: ${error.message}`);
                }
            }
        }
    });
});