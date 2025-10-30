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
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.toggle('visible');
            sidebarOverlay.classList.toggle('visible');
        });
        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('visible');
            sidebarOverlay.classList.remove('visible');
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', (event) => {
            event.preventDefault();
            localStorage.removeItem('authToken');
            alert('You have been logged out.');
            window.location.href = 'login.html';
        });
    }

    try {
        const userProfile = await api.getUserProfile();
        if (userProfile) {
            userAvatar.src = userProfile.avatarUrl;
            userName.textContent = userProfile.fullName;
            userStats.textContent = `Earnings: ₦${userProfile.earnings.toFixed(2)} | Surveys: ${userProfile.surveysTaken}`;
        }
    } catch (error) {
        console.error('Failed to load user profile for sidebar:', error);
    }

    // --- Page Specific Logic ---
    const params = new URLSearchParams(window.location.search);
    const surveyId = params.get('id');
    const analyticsContainer = document.getElementById('analytics-container');
    const surveyTitleEl = document.getElementById('analytics-survey-title');
    const totalResponsesEl = document.getElementById('analytics-total-responses');

    if (!surveyId) {
        analyticsContainer.innerHTML = '<div class="card error-message"><p>No survey ID provided.</p></div>';
        return;
    }

    function renderAnalytics(data) {
        surveyTitleEl.textContent = `Analytics for "${data.title}"`;
        totalResponsesEl.textContent = `${data.totalResponses} Total Responses`;
        analyticsContainer.innerHTML = '';

        if (data.results.length === 0) {
            analyticsContainer.innerHTML = '<div class="card"><p>No responses have been recorded for this survey yet.</p></div>';
            return;
        }

        data.results.forEach((result, index) => {
            const card = document.createElement('div');
            card.className = 'analytics-card';
            card.innerHTML = `<h3>Q${index + 1}: ${result.text}</h3>`;

            if (result.type === 'multiple-choice' || result.type === 'checkbox' || result.type === 'rating' || result.type === 'scale') {
                const chartContainer = document.createElement('div');
                chartContainer.className = 'chart-container';
                const canvas = document.createElement('canvas');
                chartContainer.appendChild(canvas);
                card.appendChild(chartContainer);

                const chartData = (result.type === 'rating' || result.type === 'scale') ? result.distribution : result.options;

                new Chart(canvas, {
                    type: 'bar',
                    data: {
                        labels: Object.keys(chartData),
                        datasets: [{
                            label: 'Responses',
                            data: Object.values(chartData),
                            backgroundColor: 'rgba(54, 162, 235, 0.6)',
                            borderColor: 'rgba(54, 162, 235, 1)',
                            borderWidth: 1
                        }]
                    },
                    options: {
                        indexAxis: 'y',
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
                        plugins: { legend: { display: false } }
                    }
                });

                if (result.average) {
                    const avgEl = document.createElement('p');
                    avgEl.innerHTML = `<strong>Average:</strong> ${result.average}`;
                    card.appendChild(avgEl);
                }

            } else if (result.type === 'nps') {
                const npsContainer = document.createElement('div');
                npsContainer.className = 'nps-score-container';
                npsContainer.innerHTML = `
                    <div class="nps-score">${result.score}</div>
                    <p>Net Promoter Score</p>
                    <p>Promoters: ${result.promoters} | Passives: ${result.passives} | Detractors: ${result.detractors}</p>
                `;
                card.appendChild(npsContainer);

            } else if (result.type === 'text') {
                const list = document.createElement('ul');
                list.className = 'text-answers-list';
                if (result.answers.length > 0) {
                    result.answers.forEach(answer => {
                        const li = document.createElement('li');
                        li.textContent = answer;
                        list.appendChild(li);
                    });
                } else {
                    list.innerHTML = '<li>No text answers submitted.</li>';
                }
                card.appendChild(list);
            }

            analyticsContainer.appendChild(card);
        });
    }

    async function loadAnalytics() {
// in /home/lawijustice/Desktop/afr/frontend/js/surveys.js

async function loadSurveys() {
    console.log('Fetching surveys...');
    // In the future, this will call the API:
    // const surveys = await api.fetchSurveys();
    // displaySurveys(surveys);
}
        analyticsContainer.innerHTML = '<div class="spinner-container"><div class="spinner"></div></div>';
        try {
            const analyticsData = await api.getSurveyAnalytics(surveyId);
            renderAnalytics(analyticsData);
        } catch (error) {
            console.error('Failed to load analytics:', error);
            analyticsContainer.innerHTML = `<div class="card error-message"><p>Could not load analytics: ${error.message}</p></div>`;
        } finally {
            // In case of error, the spinner is replaced by the error message. No extra action needed.
        }
    }

    loadAnalytics();
});