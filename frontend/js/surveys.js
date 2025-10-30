document.addEventListener('DOMContentLoaded', () => {
    console.log('Surveys.js loaded.');
    const surveysListEl = document.getElementById('available-surveys-list');

    // Function to fetch and display available surveys
    async function loadSurveys() {
        if (!surveysListEl) return;

        try {
            const surveys = await api.getAvailableSurveys();
            surveysListEl.innerHTML = ''; // Clear spinner

            if (surveys.length === 0) {
                surveysListEl.innerHTML = '<div class="card"><p>No public surveys are available at the moment. Please check back later!</p></div>';
                return;
            }

            surveys.forEach(survey => {
                const li = document.createElement('li');
                li.classList.add('my-survey-item'); // Re-using styles from my-surveys
                li.innerHTML = `
                    <a href="take-survey.html?id=${survey.id}" class="survey-info-link">
                        <div class="survey-info">
                            <h3 class="survey-title"><i class="fas fa-poll-h"></i> ${survey.title}</h3>
                            <span class="survey-responses">Earn ₦${survey.reward || 0}</span>
                        </div>
                        <div class="survey-actions">
                            <button class="btn btn-primary btn-sm">Start Survey <i class="fas fa-arrow-right"></i></button>
                        </div>
                    </a>
                `;
                surveysListEl.appendChild(li);
            });

        } catch (error) {
            console.error('Failed to load available surveys:', error);
            surveysListEl.innerHTML = '<div class="card error-message"><p>Could not load available surveys. Please try again later.</p></div>';
        }
    }

    loadSurveys();
});