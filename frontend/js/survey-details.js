document.addEventListener('DOMContentLoaded', () => {
    // Protect this page
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
        alert('You must be logged in to view this page.');
        window.location.href = 'login.html';
        return; // Stop further execution
    }

    console.log('Survey-details.js loaded.');

    const surveyTitleEl = document.getElementById('survey-title');
    const surveyStatusEl = document.getElementById('survey-status');
    const surveyResponsesEl = document.getElementById('survey-responses');
    const startSurveyBtn = document.getElementById('start-survey-btn');
    const mainContent = document.querySelector('main.container');

    // Get the survey ID from the URL query parameter
    const params = new URLSearchParams(window.location.search);
    const surveyId = params.get('id');

    async function loadSurveyDetails() {
        if (!surveyId) {
            mainContent.innerHTML = '<h1>Error</h1><p>No Survey ID was provided in the URL.</p>';
            return;
        }

        try {
            const survey = await api.getSurveyDetails(surveyId);
            // Populate the page with the survey data
            surveyTitleEl.textContent = survey.title;
            surveyStatusEl.textContent = survey.status;
            surveyResponsesEl.textContent = survey.responses;

            if (survey.status === 'Active' && startSurveyBtn) {
                startSurveyBtn.style.display = 'inline-block';
                startSurveyBtn.addEventListener('click', () => {
                    window.location.href = `take-survey.html?id=${survey.id}`;
                });
            }
        } catch (error) {
            console.error('Failed to load survey details:', error);
            mainContent.innerHTML = `<h1>Error</h1><p>${error.message}</p>`;
        }
    }

    loadSurveyDetails();
});