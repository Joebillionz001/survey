document.addEventListener('DOMContentLoaded', () => {
    // Protect this page
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
        alert('You must be logged in to view this page.');
        window.location.href = 'login.html';
        return; // Stop further execution
    }

    const recentSurveysList = document.getElementById('recentSurveys');
    const searchInput = document.getElementById('searchInput');
    const userAvatar = document.getElementById('userAvatar');
    const userName = document.getElementById('userName');
    const welcomeUserName = document.getElementById('welcomeUserName');
    const userStats = document.getElementById('userStats');
    const surveysCompletedStat = document.getElementById('surveysCompleted');
    const totalEarningsStat = document.getElementById('totalEarnings');
    const pendingRewardsStat = document.getElementById('pendingRewards');
    const userRankingStat = document.getElementById('userRanking');
    const lineChartCtx = document.getElementById('lineChart');
    const pieChartCtx = document.getElementById('pieChart');
    const notificationsBtn = document.getElementById('notificationsBtn');
    const notificationPanel = document.getElementById('notification-panel');
    const notificationList = document.getElementById('notification-list');
    const leaderboardList = document.getElementById('leaderboard');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const logoutBtn = document.getElementById('logoutBtn');
    const dashboardContent = document.getElementById('dashboard-content');
    const spinnerContainer = document.getElementById('spinner-container');

    // Populate user info and stats
    function populateDashboardStats(data) {
        userAvatar.src = data.avatarUrl || 'https://i.pravatar.cc/150?u=default'; // Fallback avatar
        userName.textContent = data.fullName; // Sidebar name
        welcomeUserName.textContent = data.fullName.split(' ')[0]; // Welcome message name
        userStats.textContent = `Earnings: ₦${data.earnings.toFixed(2)} | Surveys: ${data.surveysTaken}`;
        surveysCompletedStat.textContent = data.surveysTaken;
        totalEarningsStat.textContent = `₦${data.earnings.toFixed(2)}`;
        pendingRewardsStat.textContent = `₦${data.pendingRewards.toFixed(2)}`;
        userRankingStat.textContent = data.ranking;
    }

    // Populate the recent surveys list
    function populateSurveys(surveys) {
        recentSurveysList.innerHTML = ''; // Clear existing list
        surveys.forEach(survey => {
            const li = document.createElement('li');
            li.dataset.surveyId = survey.id;
            li.innerHTML = `
                <span class="survey-title">${survey.title}</span>
                <span class="survey-status ${survey.status.toLowerCase()}">${survey.status}</span>
                <span class="survey-responses">${survey.responses} responses</span>
            `;
            recentSurveysList.appendChild(li);
        });
    }

    // Populate notifications list
    function populateNotifications(notifications) {
        notificationList.innerHTML = '';
        let unreadCount = 0;
        notifications.forEach(notification => {
            const li = document.createElement('li');
            li.classList.add('notification-item');
            if (!notification.read) {
                li.classList.add('unread');
                unreadCount++;
            }
            li.innerHTML = `
                <p>${notification.message}</p>
                <span>${notification.time}</span>
            `;
            notificationList.appendChild(li);
        });
        const notificationBadge = document.getElementById('notification-badge');
        notificationBadge.textContent = unreadCount > 0 ? unreadCount : '';
        notificationBadge.style.display = unreadCount > 0 ? 'flex' : 'none';
    }

    // Populate leaderboard list
    function populateLeaderboard(earners) {
        leaderboardList.innerHTML = ''; // Clear existing list
        earners.forEach(earner => {
            const li = document.createElement('li');
            li.classList.add('leaderboard-item');
            li.innerHTML = `
                <img src="${earner.avatarUrl}" alt="${earner.name}'s avatar" class="leaderboard-avatar">
                <span class="leaderboard-name">${earner.name}</span>
                <span class="leaderboard-earnings">₦${earner.earnings.toFixed(2)}</span>
            `;
            leaderboardList.appendChild(li);
        });
    }

    // Main function to initialize the dashboard
    async function initializeDashboard() {
        dashboardContent.style.display = 'none';
        spinnerContainer.style.display = 'flex';

        try {
            // Fetch data in parallel
            const [userProfile, recentSurveys, notifications, leaderboard, responsesData, statusData] = await Promise.all([
                api.getUserProfile(),
                api.getRecentSurveys(),
                api.getNotifications(),
                api.getLeaderboard(),
                api.getResponsesOverTime(),
                api.getSurveyStatusBreakdown()
            ]);

            populateDashboardStats(userProfile);
            populateSurveys(recentSurveys);
            populateNotifications(notifications);
            populateLeaderboard(leaderboard);

            initializeCharts(responsesData, statusData);
        } catch (error) {
            console.error('Failed to initialize dashboard:', error);
            alert('Could not load dashboard data. Please try again later.');
            if (error.message.includes('Token is not valid') || error.message.includes('No token')) {
                localStorage.removeItem('authToken');
                window.location.href = 'login.html';
            }
        } finally {
            spinnerContainer.style.display = 'none';
            dashboardContent.style.display = 'block';
        }
    }

    // Toggle notification panel visibility
    notificationsBtn.addEventListener('click', () => {
        notificationPanel.classList.toggle('visible');
    });

    // Initialize Charts
    function initializeCharts(responsesOverTime = [], statusBreakdown = []) {
        // Chart.js Global Config
        Chart.defaults.color = 'rgba(255, 255, 255, 0.7)';
        Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.2)';

        // Prepare line chart data
        const lineChartLabels = responsesOverTime.map(item => item._id);
        const lineChartData = responsesOverTime.map(item => item.count);

        // Line Chart - Responses Over Time
        new Chart(lineChartCtx, {
            type: 'line',
            data: {
                labels: lineChartLabels,
                datasets: [{
                    label: 'Survey Responses',
                    data: lineChartData,
                    fill: true,
                    backgroundColor: 'rgba(54, 162, 235, 0.2)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });

        // Prepare pie chart data
        const pieChartLabels = statusBreakdown.map(item => item.status);
        const pieChartData = statusBreakdown.map(item => item.count);

        // Pie Chart - Response Breakdown
        new Chart(pieChartCtx, {
            type: 'pie',
            data: {
                labels: pieChartLabels,
                datasets: [{
                    label: 'Survey Status',
                    data: pieChartData,
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.8)',
                        'rgba(54, 162, 235, 0.8)',
                        'rgba(255, 206, 86, 0.8)'
                    ],
                    borderColor: [
                        'rgba(255, 99, 132, 1)',
                        'rgba(54, 162, 235, 1)',
                        'rgba(255, 206, 86, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
            }
        });
    }

    initializeDashboard();

    // Search functionality
    searchInput.addEventListener('keyup', () => {
        const filter = searchInput.value.toLowerCase();
        const surveyItems = recentSurveysList.getElementsByTagName('li');

        Array.from(surveyItems).forEach(item => {
            const text = item.textContent || item.innerText;
            item.style.display = text.toLowerCase().includes(filter) ? '' : 'none';
        });
    });

    // Quick Actions functionality
    const quickActionsContainer = document.querySelector('.quick-actions');
    if (quickActionsContainer) {
        quickActionsContainer.addEventListener('click', (event) => {
            const button = event.target.closest('.quick-btn');
            if (!button) {
                return;
            }

            const action = button.dataset.action;

            switch (action) {
                case 'quickCreate':
                    window.location.href = 'enhanced-survey-builder.html';
                    break;
                case 'viewReports':
                    window.location.href = 'analytics-dashboard.html';
                    break;
            }
        });
    }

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
            event.preventDefault(); // Prevent default anchor behavior

            // Clear the authentication token
            localStorage.removeItem('authToken');
            alert('You have been logged out.');

            // Redirect to the login page
            window.location.href = 'login.html';
        });
    }

    // Click handler for recent surveys list
    if (recentSurveysList) {
        recentSurveysList.addEventListener('click', (event) => {
            const surveyItem = event.target.closest('li[data-survey-id]');
            if (surveyItem) {
                window.location.href = `survey-details.html?id=${surveyItem.dataset.surveyId}`;
            }
        });
    }
});