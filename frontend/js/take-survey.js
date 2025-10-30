document.addEventListener('DOMContentLoaded', async () => {
    // Protect this page
    const authToken = localStorage.getItem('authToken'); // Assuming api object is globally available like in other files
    if (!authToken) {
        alert('You must be logged in to view this page.');
        window.location.href = 'login.html';
        return; // Stop further execution
    }

    const surveyTitleEl = document.getElementById('survey-title-main');
    const questionTextEl = document.getElementById('question-text');
    const answerOptionsEl = document.getElementById('answer-options');
    const progressBarEl = document.getElementById('progress-bar');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const questionNavListEl = document.getElementById('question-nav-list');
    const surveyWrapper = document.getElementById('survey-wrapper');
    const summaryView = document.getElementById('survey-summary-view');
    const summaryList = document.getElementById('summary-list');
    const editAnswersBtn = document.getElementById('edit-answers-btn');
    const confirmSubmitBtn = document.getElementById('confirm-submit-btn');
    const clearAnswerBtn = document.getElementById('clear-answer-btn');
    const welcomeView = document.getElementById('survey-welcome-view');
    const welcomeSurveyTitle = document.getElementById('welcome-survey-title');
    const welcomeSurveyMessage = document.getElementById('welcome-survey-message');
    const saveExitBtn = document.getElementById('save-exit-btn');
    const surveyTimerEl = document.getElementById('survey-timer');
    const surveyLogoEl = document.getElementById('survey-logo');
    const beginSurveyBtn = document.getElementById('begin-survey-btn');

    let currentQuestionIndex = 0;
    let visibleQuestions = [];
    let userAnswers = [];
    let timerInterval = null;
    let surveyData = null;

    const params = new URLSearchParams(window.location.search);
    const surveyId = params.get('id');
    const storageKey = `survey_progress_${surveyId}`;

    if (!surveyId) {
        document.body.innerHTML = '<h1>Error</h1><p>No survey ID was provided.</p>';
        return;
    }

    function saveProgress() {
        if (!surveyId) return;
        const progress = {
            answers: userAnswers,
            currentQuestionIndex: currentQuestionIndex,
            timerEndTime: localStorage.getItem(`${storageKey}_endTime`)
        };
        localStorage.setItem(storageKey, JSON.stringify(progress));
    }

    function isQuestionVisible(index) {
        const question = surveyData.questions[index];
        if (!question.condition) {
            return true; // Always visible if no condition
        }
        const { questionIndex, answer } = question.condition;
        const dependencyAnswer = userAnswers[questionIndex];

        return dependencyAnswer === answer;
    }

    function updateVisibleQuestions() {
        visibleQuestions = [];
        surveyData.questions.forEach((question, index) => {
            if (isQuestionVisible(index)) {
                visibleQuestions.push({ ...question, originalIndex: index });
            }
        });
    }

    function loadQuestion(index) {
        const question = visibleQuestions[index];
        questionTextEl.textContent = question.text;
        answerOptionsEl.innerHTML = '';

        if (question.type === 'multiple-choice') {
            question.options.forEach(optionText => {
                const optionDiv = document.createElement('div');
                optionDiv.classList.add('option');
                optionDiv.textContent = optionText;
                const originalIndex = visibleQuestions[index].originalIndex;

                if (userAnswers[originalIndex] === optionText) {
                    optionDiv.classList.add('selected');
                }

                optionDiv.addEventListener('click', () => {
                    const selected = answerOptionsEl.querySelector('.selected');
                    if (selected) {
                        selected.classList.remove('selected');
                    }
                    optionDiv.classList.add('selected');
                    userAnswers[originalIndex] = optionText;
                    markQuestionAsCompleted(originalIndex);
                    updateVisibleQuestions(); // Recalculate visible questions
                    populateQuestionNav(); // Re-render sidebar
                    updateNavButtons();
                    saveProgress();
                });
                answerOptionsEl.appendChild(optionDiv);
            });

            if (question.hasOther) {
                const otherContainer = document.createElement('div');
                otherContainer.className = 'option other-option-container';

                const otherLabel = document.createElement('span');
                otherLabel.textContent = 'Other';

                const otherInput = document.createElement('input');
                otherInput.type = 'text';
                otherInput.className = 'other-input';
                otherInput.style.display = 'none';

                otherContainer.appendChild(otherLabel);
                otherContainer.appendChild(otherInput);
                answerOptionsEl.appendChild(otherContainer);

                otherContainer.addEventListener('click', () => {
                    const selected = answerOptionsEl.querySelector('.selected');
                    if (selected) selected.classList.remove('selected');
                    otherContainer.classList.add('selected');
                    otherInput.style.display = 'inline-block';
                    otherInput.focus();
                    userAnswers[originalIndex] = otherInput.value;
                    updateNavButtons();
                });

                otherInput.addEventListener('input', () => {
                    userAnswers[originalIndex] = otherInput.value;
                    markQuestionAsCompleted(originalIndex);
                    updateNavButtons();
                    saveProgress();
                });
            }
        } else if (question.type === 'text') {
            const textArea = document.createElement('textarea');
            textArea.classList.add('text-answer');
            textArea.placeholder = 'Type your answer here...';
            textArea.value = userAnswers[visibleQuestions[index].originalIndex] || '';

            textArea.addEventListener('input', () => {
                userAnswers[visibleQuestions[index].originalIndex] = textArea.value;
                if (textArea.value.trim() !== '') {
                    markQuestionAsCompleted(visibleQuestions[index].originalIndex);
                } else {
                    const navItem = document.querySelector(`.question-nav-item[data-original-index="${visibleQuestions[index].originalIndex}"]`);
                    if (navItem) navItem.classList.remove('completed');
                }
                updateNavButtons();
                saveProgress();
            });
            answerOptionsEl.appendChild(textArea);
        } else if (question.type === 'checkbox') {
            const originalIndex = visibleQuestions[index].originalIndex;
            if (!Array.isArray(userAnswers[originalIndex])) {
                userAnswers[originalIndex] = [];
            }

            question.options.forEach(optionText => {
                const optionDiv = document.createElement('div');
                optionDiv.classList.add('option', 'checkbox-option');
                optionDiv.textContent = optionText;

                if (userAnswers[originalIndex].includes(optionText)) {
                    optionDiv.classList.add('selected');
                }

                optionDiv.addEventListener('click', () => {
                    const selectedCount = userAnswers[originalIndex].length;
                    const isSelected = optionDiv.classList.contains('selected');

                    if (!isSelected && question.maxSelections && selectedCount >= question.maxSelections) {
                        alert(`You can only select a maximum of ${question.maxSelections} options.`);
                        return;
                    }

                    optionDiv.classList.toggle('selected');
                    if (!isSelected) {
                        userAnswers[originalIndex].push(optionText);
                    } else {
                        userAnswers[originalIndex] = userAnswers[originalIndex].filter(ans => ans !== optionText);
                    }

                    if (userAnswers[originalIndex].length >= (question.minSelections || 1)) {
                        markQuestionAsCompleted(originalIndex);
                    } else {
                        const navItem = document.querySelector(`.question-nav-item[data-original-index="${originalIndex}"]`);
                        if (navItem) navItem.classList.remove('completed');
                    }
                    updateNavButtons();
                    saveProgress();
                });
                answerOptionsEl.appendChild(optionDiv);
            });
        } else if (question.type === 'rating') {
            const ratingContainer = document.createElement('div');
            ratingContainer.classList.add('rating-container');
            const maxRating = question.maxRating || 5;
            const originalIndex = visibleQuestions[index].originalIndex;
            const currentRating = userAnswers[originalIndex] || 0;

            for (let i = 1; i <= maxRating; i++) {
                const star = document.createElement('i');
                star.classList.add('fas', 'fa-star', 'rating-star');
                star.dataset.value = i;
                if (i <= currentRating) {
                    star.classList.add('selected');
                }
                ratingContainer.appendChild(star);
            }

            ratingContainer.addEventListener('click', (e) => {
                if (e.target.classList.contains('rating-star')) {
                    const rating = parseInt(e.target.dataset.value, 10);
                    userAnswers[originalIndex] = rating;
                    markQuestionAsCompleted(originalIndex);
                    updateVisibleQuestions();
                    populateQuestionNav();
                    updateNavButtons();
                    saveProgress();
                    ratingContainer.querySelectorAll('.rating-star').forEach(s => {
                        s.classList.toggle('selected', parseInt(s.dataset.value, 10) <= rating);
                    });
                }
            });

            ratingContainer.addEventListener('mouseover', (e) => {
                if (e.target.classList.contains('rating-star')) {
                    const hoverValue = parseInt(e.target.dataset.value, 10);
                    ratingContainer.querySelectorAll('.rating-star').forEach(s => s.classList.toggle('hover', parseInt(s.dataset.value, 10) <= hoverValue));
                }
            });
            ratingContainer.addEventListener('mouseout', () => ratingContainer.querySelectorAll('.rating-star').forEach(s => s.classList.remove('hover')));
            answerOptionsEl.appendChild(ratingContainer);
        } else if (question.type === 'scale') {
            const scaleContainer = document.createElement('div');
            scaleContainer.classList.add('scale-container');

            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = question.min || 1;
            slider.max = question.max || 10;
            const originalIndex = visibleQuestions[index].originalIndex;
            slider.value = userAnswers[originalIndex] || slider.min;
            slider.classList.add('scale-slider');

            const labels = document.createElement('div');
            labels.classList.add('scale-labels');
            labels.innerHTML = `
                <span>${question.minLabel || ''}</span>
                <span class="scale-value">${slider.value}</span>
                <span>${question.maxLabel || ''}</span>
            `;

            slider.addEventListener('input', () => {
                const value = parseInt(slider.value, 10);
                userAnswers[originalIndex] = value;
                labels.querySelector('.scale-value').textContent = value;
                if (!scaleContainer.classList.contains('interacted')) {
                    scaleContainer.classList.add('interacted');
                    markQuestionAsCompleted(originalIndex);
                    updateNavButtons();
                    saveProgress();
                }
            });

            scaleContainer.appendChild(slider);
            scaleContainer.appendChild(labels);
            answerOptionsEl.appendChild(scaleContainer);
        } else if (question.type === 'nps') {
            const npsContainer = document.createElement('div');
            npsContainer.classList.add('nps-container');
            const originalIndex = visibleQuestions[index].originalIndex;
            const currentAnswer = userAnswers[originalIndex];

            for (let i = 0; i <= 10; i++) {
                const npsItem = document.createElement('div');
                npsItem.classList.add('nps-item');
                npsItem.textContent = i;
                npsItem.dataset.value = i;
                if (i === currentAnswer) {
                    npsItem.classList.add('selected');
                }
                npsContainer.appendChild(npsItem);
            }

            npsContainer.addEventListener('click', (e) => {
                if (e.target.classList.contains('nps-item')) {
                    const value = parseInt(e.target.dataset.value, 10);
                    userAnswers[originalIndex] = value;
                    markQuestionAsCompleted(originalIndex);
                    updateVisibleQuestions();
                    populateQuestionNav();
                    updateNavButtons();
                    saveProgress();
                    npsContainer.querySelectorAll('.nps-item').forEach(item => {
                        item.classList.toggle('selected', parseInt(item.dataset.value, 10) === value);
                    });
                }
            });

            answerOptionsEl.appendChild(npsContainer);
        }

        updateProgress();
        updateNavButtons();
        updateActiveQuestionInNav(index);
    }

    function updateProgress() {
        const progress = ((currentQuestionIndex + 1) / visibleQuestions.length) * 100;
        progressBarEl.style.width = `${progress}%`;
    }

    function updateNavButtons() {
        prevBtn.disabled = currentQuestionIndex === 0;

        const currentVisibleQuestion = visibleQuestions[currentQuestionIndex];
        if (!currentVisibleQuestion) return;

        const originalIndex = currentVisibleQuestion.originalIndex;
        const currentAnswer = userAnswers[originalIndex];
        let isAnswered = false;
        if (Array.isArray(currentAnswer)) {
            const min = currentVisibleQuestion.minSelections || (currentVisibleQuestion.required ? 1 : 0);
            if (min > 0) {
                isAnswered = currentAnswer.length >= min;
            } else {
                isAnswered = true; // Not required, so it's always "answered" enough to proceed
            }
        } else if (typeof currentAnswer === 'string') {
            isAnswered = currentAnswer.trim() !== '';
        } else if (typeof currentAnswer === 'number') {
            isAnswered = currentAnswer !== undefined;
        }

        nextBtn.disabled = currentVisibleQuestion.required && !isAnswered;
        if (currentQuestionIndex === visibleQuestions.length - 1 && isAnswered) {
            nextBtn.textContent = 'Review Answers';
        } else {
            nextBtn.textContent = 'Next';
        }
    }

    function populateQuestionNav() {
        questionNavListEl.innerHTML = '';
        visibleQuestions.forEach((q, index) => {
            const li = document.createElement('li');
            li.classList.add('question-nav-item');
            li.dataset.visibleIndex = index;
            li.dataset.originalIndex = q.originalIndex;
            li.innerHTML = `
                <span>Question ${index + 1}</span>
                <i class="fas fa-check icon"></i>
            `;
            if (userAnswers[q.originalIndex] !== undefined) {
                li.classList.add('completed');
            }
            questionNavListEl.appendChild(li);
        });
        updateActiveQuestionInNav(currentQuestionIndex);
    }

    function updateActiveQuestionInNav(activeIndex) {
        document.querySelectorAll('.question-nav-item').forEach(item => {
            item.classList.remove('active');
            if (parseInt(item.dataset.visibleIndex, 10) === activeIndex) {
                item.classList.add('active');
            }
        });
    }

    function markQuestionAsCompleted(index) {
        const navItem = document.querySelector(`.question-nav-item[data-original-index="${index}"]`);
        if (navItem) {
            navItem.classList.add('completed');
        }
    }

    function showSummaryView() {
        summaryList.innerHTML = '';
        visibleQuestions.forEach((q, index) => {
            const li = document.createElement('li');
            li.dataset.visibleIndex = index;
            const question = q;
            let answer = userAnswers[q.originalIndex] || 'Not answered';
            if (Array.isArray(answer)) {
                answer = answer.length > 0 ? answer.join(', ') : 'Not answered';
            } else if (typeof answer === 'number' && answer > 0) {
                answer = `${answer} out of ${question.maxRating || 5} stars`;
            } else if (question.type === 'nps' && typeof answer === 'number') {
                answer = `${answer} out of 10`;
            } else if (typeof answer === 'number') {
                answer = `${answer} on a scale of ${question.min || 1} to ${question.max || 10}`;
            }

            li.innerHTML = `
                <strong>${index + 1}. ${question.text}</strong>
                <span>${answer}</span>
            `;
            summaryList.appendChild(li);
        });

        surveyWrapper.style.display = 'none';
        summaryView.style.display = 'block';
    }

    function showQuestionView() {
        summaryView.style.display = 'none';
        surveyWrapper.style.display = 'flex';
    }

    summaryList.addEventListener('click', (e) => {
        const summaryItem = e.target.closest('li[data-visible-index]');
        if (summaryItem) {
            const index = parseInt(summaryItem.dataset.visibleIndex, 10);
            currentQuestionIndex = index;
            showQuestionView();
            loadQuestion(currentQuestionIndex);
        }
    });

    editAnswersBtn.addEventListener('click', showQuestionView);
    confirmSubmitBtn.addEventListener('click', async () => { // Made async
        if (confirm('Are you sure you want to submit your answers?')) {
            try {
                // Prepare data for submission to backend
                const submissionAnswers = visibleQuestions.map(q => {
                    const originalIndex = q.originalIndex;
                    let answer = userAnswers[originalIndex];
                    // Ensure answer is in a format suitable for backend (e.g., string, array of strings, number)
                    if (Array.isArray(answer)) {
                        answer = answer.length > 0 ? answer : null;
                    } else if (typeof answer === 'string') {
                        answer = answer.trim() !== '' ? answer.trim() : null;
                    }
                    // For rating/scale/nps, numbers are fine
                    return {
                        questionText: q.text, // Include question text for context in response
                        questionType: q.type,
                        answer: answer
                    };
                }).filter(item => item.answer !== null); // Filter out unanswered questions if desired, or send nulls

                await api.submitSurveyResponses(surveyId, submissionAnswers);

                // Evaluate outcomes
                let thankYouMessage = surveyData.outcomes?.find(o => o.isDefault)?.message || 'Thank you for your submission!';

                const customOutcome = surveyData.outcomes?.find(outcome => {
                    if (!outcome.condition || outcome.isDefault) return false;
                    const { questionIndex, answer } = outcome.condition;
                    const userAnswer = userAnswers[questionIndex];
                    // Simple equality check for now. Can be expanded with more operators.
                    return String(userAnswer) === String(answer);
                });

                if (customOutcome) {
                    thankYouMessage = customOutcome.message;
                }

                // Prepare data for printing
                const printableAnswers = visibleQuestions.map(q => {
                    let answer = userAnswers[q.originalIndex] || 'Not answered';
                    if (Array.isArray(answer)) {
                        answer = answer.length > 0 ? answer.join(', ') : 'Not answered';
                    } else if (typeof answer === 'number' && q.type === 'rating') {
                        answer = `${answer} out of ${q.maxRating || 5} stars`;
                    } else if (q.type === 'nps' && typeof answer === 'number') {
                        answer = `${answer} out of 10`;
                    } else if (q.type === 'scale' && typeof answer === 'number') {
                        answer = `${answer} on a scale of ${q.min || 1} to ${q.max || 10}`;
                    }
                    return { question: q.text, answer: answer };
                });

                const submissionData = {
                    title: surveyData.title,
                    answers: printableAnswers
                };
                sessionStorage.setItem('lastSurveySubmission', JSON.stringify(submissionData));

                if (surveyData.oneResponsePerUser && surveyId) localStorage.setItem(`survey_submitted_${surveyId}`, 'true');

                localStorage.removeItem(storageKey); // Clear saved progress on submission
                localStorage.removeItem(`${storageKey}_endTime`);

                if (surveyData.redirectUrl) {
                    window.location.href = surveyData.redirectUrl;
                } else {
                    // Pass the message to the thank you page
                    window.location.href = `survey-complete.html?message=${encodeURIComponent(thankYouMessage)}`;
                }
            } catch (error) {
                console.error('Survey submission failed:', error);
                alert(`Failed to submit survey: ${error.message}`);
            }
        }
    });

    clearAnswerBtn.addEventListener('click', () => {
        const originalIndex = visibleQuestions[currentQuestionIndex].originalIndex;
        const questionType = visibleQuestions[currentQuestionIndex].type;

        if (questionType === 'checkbox') {
            userAnswers[originalIndex] = [];
        } else {
            userAnswers[originalIndex] = undefined;
        }

        const navItem = document.querySelector(`.question-nav-item[data-original-index="${originalIndex}"]`);
        if (navItem) {
            navItem.classList.remove('completed');
        }

        saveProgress();
        loadQuestion(currentQuestionIndex);
    });

    // Add click listener to the question navigation sidebar
    if (questionNavListEl) {
        questionNavListEl.addEventListener('click', (event) => {
            const navItem = event.target.closest('.question-nav-item[data-visible-index]');
            if (navItem) {
                const index = parseInt(navItem.dataset.visibleIndex, 10);
                currentQuestionIndex = index;
                loadQuestion(currentQuestionIndex);
            }
        });
    }

    prevBtn.addEventListener('click', () => {
        if (currentQuestionIndex > 0) {
            currentQuestionIndex--;
            loadQuestion(currentQuestionIndex);
        }
    });

    nextBtn.addEventListener('click', () => {
        if (currentQuestionIndex < visibleQuestions.length - 1) {
            currentQuestionIndex++;
            loadQuestion(currentQuestionIndex);
        } else {
            // Show the summary view
            showSummaryView();
        }
    });

    function startTimer(durationInMinutes) {
        surveyTimerEl.style.display = 'block';
        const storageEndTimeKey = `${storageKey}_endTime`;
        let endTime = localStorage.getItem(storageEndTimeKey);

        if (!endTime) {
            endTime = Date.now() + durationInMinutes * 60 * 1000;
            localStorage.setItem(storageEndTimeKey, endTime);
        }

        function updateTimer() {
            const now = Date.now();
            const timeLeft = endTime - now;

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                surveyTimerEl.textContent = '00:00';
                alert('Time is up! Your survey will be submitted automatically.');
                localStorage.removeItem(storageKey);
                localStorage.removeItem(storageEndTimeKey);
                window.location.href = 'survey-complete.html';
                return;
            }

            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

            surveyTimerEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }

        updateTimer(); // Initial call
        timerInterval = setInterval(updateTimer, 1000);
    }

    function initializeSurvey() {
        // Load progress from localStorage
        const savedProgress = localStorage.getItem(storageKey);
        if (savedProgress) {
            const progress = JSON.parse(savedProgress);
            userAnswers = progress.answers || [];
            currentQuestionIndex = progress.currentQuestionIndex || 0;
        }

        if (surveyData.timeLimit) {
            startTimer(surveyData.timeLimit);
        }

        if (surveyData.allowResume) {
            saveExitBtn.style.display = 'inline-block';
        }

        updateVisibleQuestions();
        populateQuestionNav();
        loadQuestion(currentQuestionIndex);

        welcomeView.style.display = 'none';
        surveyWrapper.style.display = 'flex';
    }

    // Initial setup
    surveyTitleEl.textContent = surveyData.title;
    welcomeSurveyTitle.textContent = surveyData.title;
    if (surveyData.welcomeMessage) {
        welcomeSurveyMessage.textContent = surveyData.welcomeMessage;
    }
    if (surveyData.logoUrl) {
        surveyLogoEl.src = surveyData.logoUrl;
        surveyLogoEl.style.display = 'block';
    }
    if (surveyData.themeColor) {
        document.documentElement.style.setProperty('--theme-primary-color', surveyData.themeColor);
        // A simple function to lighten a hex color for the 'light' version
        const lightenColor = (hex, percent) => {
            const num = parseInt(hex.replace("#", ""), 16), amt = Math.round(2.55 * percent), R = (num >> 16) + amt, G = (num >> 8 & 0x00FF) + amt, B = (num & 0x0000FF) + amt;
            return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 + (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 + (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
        };
        document.documentElement.style.setProperty('--theme-primary-light-color', lightenColor(surveyData.themeColor, 60));
    }
    if (surveyData.backgroundImageUrl) {
        document.body.style.backgroundImage = `url('${surveyData.backgroundImageUrl}')`;
        document.body.style.backgroundSize = 'cover';
    }

    // Check for invite-only status
    if (surveyData.visibility === 'invite-only') {
        const inviteToken = params.get('invite_token');
        // In a real app, you would validate this token against a backend list.
        if (!inviteToken) {
            welcomeSurveyTitle.textContent = 'Invalid Invitation';
            welcomeSurveyMessage.innerHTML = 'This survey is by invitation only. Please use the link provided in your invitation.';
            beginSurveyBtn.style.display = 'none';
            const progressP = welcomeView.querySelector('p:last-of-type');
            if (progressP) progressP.style.display = 'none';
            return; // Stop execution
        }
    }

    // Check if user has already taken this survey (simulation)
    if (surveyData.oneResponsePerUser && surveyId && localStorage.getItem(`survey_submitted_${surveyId}`)) {
        welcomeSurveyTitle.textContent = 'Already Completed';
        welcomeSurveyMessage.innerHTML = 'You have already submitted a response for this survey. Thank you!';
        // Hide the start button and any other interactive elements
        beginSurveyBtn.style.display = 'none';
        const progressP = welcomeView.querySelector('p:last-of-type');
        if (progressP) progressP.style.display = 'none';
        return; // Stop further execution
    }

    // Check for closing date
    if (surveyData.closingDate && new Date(surveyData.closingDate) < new Date()) {
        welcomeSurveyTitle.textContent = 'Survey Closed';
        welcomeSurveyMessage.innerHTML = 'We are no longer accepting responses for this survey. Thank you for your interest.';
        // Hide the start button and any other interactive elements
        beginSurveyBtn.style.display = 'none';
        const progressP = welcomeView.querySelector('p:last-of-type');
        if (progressP) progressP.style.display = 'none';
        return; // Stop further execution
    }

    // Check for password protection
    if (surveyData.password) {
        const enteredPassword = prompt('This survey is password protected. Please enter the password:');
        if (enteredPassword !== surveyData.password) {
            alert('Incorrect password. You will be redirected.');
            window.location.href = 'surveys.html'; // Or wherever you want to send them
            return; // Stop execution
        }
    }

    // Stop timer when leaving the page
    window.addEventListener('beforeunload', () => {
        if (timerInterval) {
            clearInterval(timerInterval);
        }
    });

    function setupWelcomeScreen() {
        // Initial setup
        surveyTitleEl.textContent = surveyData.title;
        welcomeSurveyTitle.textContent = surveyData.title;
        if (surveyData.welcomeMessage) {
            welcomeSurveyMessage.textContent = surveyData.welcomeMessage;
        }
        if (surveyData.logoUrl) {
            surveyLogoEl.src = surveyData.logoUrl;
            surveyLogoEl.style.display = 'block';
        }
        if (surveyData.themeColor) {
            document.documentElement.style.setProperty('--theme-primary-color', surveyData.themeColor);
            // A simple function to lighten a hex color for the 'light' version
            const lightenColor = (hex, percent) => {
                const num = parseInt(hex.replace("#", ""), 16), amt = Math.round(2.55 * percent), R = (num >> 16) + amt, G = (num >> 8 & 0x00FF) + amt, B = (num & 0x0000FF) + amt;
                return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 + (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 + (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
            };
            document.documentElement.style.setProperty('--theme-primary-light-color', lightenColor(surveyData.themeColor, 60));
        }
        if (surveyData.backgroundImageUrl) {
            document.body.style.backgroundImage = `url('${surveyData.backgroundImageUrl}')`;
            document.body.style.backgroundSize = 'cover';
        }

        // Check if user has already taken this survey (backend-driven)
        if (surveyData.oneResponsePerUser && surveyData.hasUserSubmitted) {
            welcomeSurveyTitle.textContent = 'Already Completed';
            welcomeSurveyMessage.innerHTML = 'You have already submitted a response for this survey. Thank you!';
            // Hide the start button and any other interactive elements
            beginSurveyBtn.style.display = 'none';
            const progressP = welcomeView.querySelector('p:last-of-type');
            if (progressP) progressP.style.display = 'none';
            return;
        }

        // Check for closing date
        if (surveyData.closingDate && new Date(surveyData.closingDate) < new Date()) {
            welcomeSurveyTitle.textContent = 'Survey Closed';
            welcomeSurveyMessage.innerHTML = 'We are no longer accepting responses for this survey. Thank you for your interest.';
            // Hide the start button and any other interactive elements
            beginSurveyBtn.style.display = 'none';
            const progressP = welcomeView.querySelector('p:last-of-type');
            if (progressP) progressP.style.display = 'none';
            return; // Stop further execution
        }

        // Check for password protection
        if (surveyData.password) {
            const enteredPassword = prompt('This survey is password protected. Please enter the password:');
            if (enteredPassword !== surveyData.password) {
                alert('Incorrect password. You will be redirected.');
                window.location.href = 'surveys.html'; // Or wherever you want to send them
                return; // Stop execution
            }
        }

        // If all checks pass, the begin button is available.
        beginSurveyBtn.addEventListener('click', initializeSurvey);
    }

    async function loadAndSetupSurvey() {
        try {
            const inviteToken = params.get('invite_token');
            // Pass the surveyId and inviteToken to the backend for validation
            surveyData = await api.getSurveyForTaking(surveyId, inviteToken);
            if (!surveyData) throw new Error('Survey not found or is not active.');

            // All checks passed, set up the welcome screen
            setupWelcomeScreen();
        } catch (error) {
            console.error('Failed to load survey:', error);
            welcomeSurveyTitle.textContent = 'Error Loading Survey';
            welcomeSurveyMessage.textContent = error.message || 'Could not load the survey. It may have been closed, does not exist, or your invite is invalid.';
            beginSurveyBtn.style.display = 'none';
        }
    }

    loadAndSetupSurvey();
});