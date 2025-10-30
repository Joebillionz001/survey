document.addEventListener('DOMContentLoaded', async () => {
    // Protect this page
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
        alert('You must be logged in to view this page.');
        window.location.href = 'login.html';
        return; // Stop further execution
    }

    // --- Sidebar & Shared Elements Logic (Copied from my-surveys.js) ---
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

    const userProfile = await api.getUserProfile();
    if (userProfile) {
        userAvatar.src = userProfile.avatarUrl;
        userName.textContent = userProfile.fullName; // Changed from .name to .fullName
        userStats.textContent = `Earnings: ₦${userProfile.earnings.toFixed(2)} | Surveys: ${userProfile.surveysTaken}`;
    }

    // --- Page Specific Logic ---
    const builderTitle = document.getElementById('builder-title');
    const surveyBuilderForm = document.getElementById('survey-builder-form');
    const surveyTitleInput = document.getElementById('survey-title');
    const surveyStatusInput = document.getElementById('survey-status');
    const surveyVisibilityInput = document.getElementById('survey-visibility');
    const questionsContainer = document.getElementById('questions-container');
    const addQuestionBtn = document.getElementById('add-question-btn');

    const params = new URLSearchParams(window.location.search);
    const surveyId = params.get('id');
    let surveyQuestions = [];

    // --- Helper to format date for datetime-local input ---
    function toLocalISOString(date) {
        if (!date) return '';
        const d = new Date(date);
        const tzoffset = d.getTimezoneOffset() * 60000; //offset in milliseconds
        const localISOTime = (new Date(d - tzoffset)).toISOString().slice(0, -1);
        return localISOTime.substring(0, 16);
    }

    // --- Helper to get value or null ---
    function getValueOrNull(elementId) {
        const element = document.getElementById(elementId);
        return element.value ? element.value : null;
    }

    const questionTypes = ['multiple-choice', 'checkbox', 'text', 'rating', 'scale', 'nps'];

    function renderQuestions() {
        questionsContainer.innerHTML = '';
        surveyQuestions.forEach((q, index) => {
            const questionCard = document.createElement('div');
            questionCard.className = 'question-card';
            questionCard.dataset.index = index;

            const typeOptions = questionTypes.map(t => `<option value="${t}" ${q.type === t ? 'selected' : ''}>${t.replace('-', ' ')}</option>`).join('');

            questionCard.innerHTML = `
                <div class="question-card-header">
                    <h3>Question ${index + 1}</h3>
                    <button type="button" class="btn-icon danger" data-action="delete-question" title="Delete Question"><i class="fas fa-trash"></i></button>
                </div>
                <div class="form-group">
                    <label>Question Text</label>
                    <input type="text" class="question-text-input" value="${q.text || ''}" placeholder="Enter your question">
                </div>
                <div class="form-group">
                    <label>Question Type</label>
                    <select class="question-type-select">${typeOptions}</select>
                </div>
                <div class="question-options-container" style="display: ${['multiple-choice', 'checkbox'].includes(q.type) ? 'block' : 'none'}">
                    <label>Options</label>
                    <div class="options-list"></div>
                    <button type="button" class="btn btn-secondary btn-sm" data-action="add-option">+ Add Option</button>
                </div>
            `;

            questionsContainer.appendChild(questionCard);

            // Render options if any
            if (['multiple-choice', 'checkbox'].includes(q.type)) {
                const optionsList = questionCard.querySelector('.options-list');
                q.options?.forEach(opt => {
                    const optionEl = document.createElement('div');
                    optionEl.className = 'option-input-group';
                    optionEl.innerHTML = `
                        <input type="text" value="${opt}" class="option-text-input">
                        <button type="button" class="btn-icon danger" data-action="delete-option"><i class="fas fa-times"></i></button>
                    `;
                    optionsList.appendChild(optionEl);
                });
            }
        });
    }

    addQuestionBtn.addEventListener('click', () => {
        surveyQuestions.push({ type: 'multiple-choice', text: '', options: ['Option 1'] });
        renderQuestions();
    });

    questionsContainer.addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;

        const action = target.dataset.action;
        const questionCard = target.closest('.question-card');
        const index = parseInt(questionCard.dataset.index, 10);

        if (action === 'delete-question') {
            if (confirm('Are you sure you want to delete this question?')) {
                surveyQuestions.splice(index, 1);
                renderQuestions();
            }
        } else if (action === 'add-option') {
            if (!surveyQuestions[index].options) {
                surveyQuestions[index].options = [];
            }
            surveyQuestions[index].options.push(`New Option ${surveyQuestions[index].options.length + 1}`);
            renderQuestions();
        } else if (action === 'delete-option') {
            const optionGroup = target.closest('.option-input-group');
            const optionsList = questionCard.querySelector('.options-list');
            const optionIndex = Array.from(optionsList.children).indexOf(optionGroup);

            if (optionIndex > -1) {
                surveyQuestions[index].options.splice(optionIndex, 1);
                renderQuestions();
            }
        }
    });

    questionsContainer.addEventListener('change', (e) => {
        if (e.target.classList.contains('question-type-select')) {
            const questionCard = e.target.closest('.question-card');
            const index = parseInt(questionCard.dataset.index, 10);
            const newType = e.target.value;
            surveyQuestions[index].type = newType;

            // When type changes, re-render to show/hide options container
            renderQuestions();
        }
    });

    function populateForm(surveyData) {
        surveyTitleInput.value = surveyData.title || '';
        surveyStatusInput.value = surveyData.status || 'Draft';
        surveyVisibilityInput.value = surveyData.visibility || 'public';
        document.getElementById('survey-activation-date').value = toLocalISOString(surveyData.activationDate);
        document.getElementById('survey-closing-date').value = toLocalISOString(surveyData.closingDate);
        document.getElementById('survey-welcome-message').value = surveyData.welcomeMessage || '';
        document.getElementById('survey-time-limit').value = surveyData.timeLimit || '';
        document.getElementById('survey-max-responses').value = surveyData.maxResponses || '';
        document.getElementById('one-response-per-user').checked = surveyData.oneResponsePerUser || false;
        document.getElementById('allow-resume').checked = surveyData.allowResume || false;
        document.getElementById('survey-theme-color').value = surveyData.themeColor || '#007bff';
        document.getElementById('logo-preview').src = surveyData.logoUrl || 'https://via.placeholder.com/150x50?text=No+Logo';
        document.getElementById('bg-image-preview').src = surveyData.backgroundImageUrl || 'https://via.placeholder.com/150x50?text=No+Image';
        document.getElementById('survey-redirect-url').value = surveyData.redirectUrl || '';
        document.getElementById('survey-password').value = surveyData.password || '';

        surveyQuestions = surveyData.questions || [];
        renderQuestions();

        // Trigger change to show/hide invite-only section
        surveyVisibilityInput.dispatchEvent(new Event('change'));
    }

    // --- Event Listeners ---
    const inviteOnlyOptions = document.getElementById('invite-only-options');
    const inviteLinkInput = document.getElementById('invite-link');
    surveyVisibilityInput.addEventListener('change', () => {
        if (surveyVisibilityInput.value === 'invite-only') {
            inviteOnlyOptions.style.display = 'block';
            if (!surveyId) {
                inviteLinkInput.value = 'Save the survey first to generate an invite link.';
                document.getElementById('generate-invite-btn').disabled = true;
            } else {
                inviteLinkInput.value = 'Click "Generate Link" to create a new invite URL.';
                document.getElementById('generate-invite-btn').disabled = false;
            }
        } else {
            inviteOnlyOptions.style.display = 'none';
        }
    });

    document.getElementById('generate-invite-btn').addEventListener('click', async () => {
        const response = await api.generateInviteToken(surveyId);
        inviteLinkInput.value = response.inviteUrl;
    });

    // --- File Upload Logic ---
    const logoUploadInput = document.getElementById('logo-upload');
    const logoPreview = document.getElementById('logo-preview');
    const bgImageUploadInput = document.getElementById('bg-image-upload');
    const bgImagePreview = document.getElementById('bg-image-preview');

    async function handleFileUpload(file, previewElement) {
        if (!file) return null;

        // Show instant preview
        const previewUrl = URL.createObjectURL(file);
        previewElement.src = previewUrl;

        try {
            const response = await api.uploadSurveyAsset(file);
            // Store the real URL from the server in a data attribute
            previewElement.dataset.realUrl = response.assetUrl;
            return response.assetUrl;
        } catch (error) {
            alert(`Error uploading file: ${error.message}`);
            // Revert preview if upload fails
            previewElement.src = previewElement.dataset.originalUrl || 'https://via.placeholder.com/150x50?text=Error';
            return null;
        }
    }

    logoUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        handleFileUpload(file, logoPreview);
    });

    bgImageUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        handleFileUpload(file, bgImagePreview);
    });

    function updateSurveyDataFromDOM() {
        const questionCards = document.querySelectorAll('.question-card');
        const newQuestions = [];
        questionCards.forEach(card => {
            const question = {
                text: card.querySelector('.question-text-input').value,
                type: card.querySelector('.question-type-select').value,
                options: []
            };
            if (['multiple-choice', 'checkbox'].includes(question.type)) {
                card.querySelectorAll('.option-text-input').forEach(optInput => {
                    question.options.push(optInput.value);
                });
            }
            newQuestions.push(question);
        });
        surveyQuestions = newQuestions;
    }

    surveyBuilderForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        updateSurveyDataFromDOM();

        if (!surveyTitleInput.value) {
            alert('Survey title cannot be empty.');
            return;
        }

        const surveyPayload = {
            title: surveyTitleInput.value,
            status: surveyStatusInput.value,
            visibility: surveyVisibilityInput.value,
            activationDate: getValueOrNull('survey-activation-date'),
            closingDate: getValueOrNull('survey-closing-date'),
            welcomeMessage: getValueOrNull('survey-welcome-message'),
            timeLimit: parseInt(document.getElementById('survey-time-limit').value, 10) || null,
            maxResponses: parseInt(document.getElementById('survey-max-responses').value, 10) || null,
            oneResponsePerUser: document.getElementById('one-response-per-user').checked,
            allowResume: document.getElementById('allow-resume').checked,
            themeColor: document.getElementById('survey-theme-color').value,
            logoUrl: document.getElementById('logo-preview').dataset.realUrl || null,
            backgroundImageUrl: document.getElementById('bg-image-preview').dataset.realUrl || null,
            redirectUrl: getValueOrNull('survey-redirect-url'),
            password: getValueOrNull('survey-password'),
            questions: surveyQuestions,
            // Outcomes would be handled here as well
        };

        try {
            if (surveyId) {
                await api.updateSurvey(surveyId, surveyPayload);
                alert('Survey updated successfully!');
            } else {
                const newSurvey = await api.createSurvey(surveyPayload);
                alert('Survey created successfully!');
                // Optionally redirect to the edit page of the newly created survey
                // window.location.href = `enhanced-survey-builder.html?id=${newSurvey._id}`;
            }
            window.location.href = 'my-surveys.html';
        } catch (error) {
            console.error('Failed to save survey:', error);
            alert('An error occurred while saving the survey.');
        }
    });

    // --- Initial Load ---
    async function initializeBuilder() {
        if (surveyId) {
            builderTitle.textContent = 'Edit Survey';
            const surveyData = await api.getSurveyForEdit(surveyId);
            if (surveyData) {
                populateForm(surveyData);
            }
        }
    }

    initializeBuilder();
});