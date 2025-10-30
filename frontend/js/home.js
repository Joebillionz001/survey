document.addEventListener('DOMContentLoaded', () => {
    const featuredSurveysList = document.getElementById('featured-surveys-list');

    async function loadFeaturedSurveys() {
        if (!featuredSurveysList) return;

        try {
            const surveys = await api.getFeaturedSurveys();
            featuredSurveysList.innerHTML = ''; // Clear loading/error state

            if (surveys.length === 0) {
                featuredSurveysList.innerHTML = '<li>No featured surveys available at the moment. Check back soon!</li>';
                return;
            }

            const icons = ['💼', '🛍️', '🍔', '📱', '📈', '💡'];
            surveys.forEach((survey, index) => {
                const li = document.createElement('li');
                const icon = icons[index % icons.length]; // Cycle through icons
                li.innerHTML = `${icon} ${survey.title} — Earn ₦${survey.reward || 0}`;
                featuredSurveysList.appendChild(li);
            });

        } catch (error) {
            console.error('Failed to load featured surveys:', error);
            featuredSurveysList.innerHTML = '<li>Could not load surveys at this time.</li>';
        }
    }

    loadFeaturedSurveys();
});