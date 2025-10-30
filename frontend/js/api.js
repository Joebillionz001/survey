/* eslint-disable no-unused-vars */

/**
 * =================================================================
 * REAL API
 * =================================================================
 * This file contains functions to interact with the backend server.
 * It replaces the mock-api.js file.
 */

const handleResponse = async (response) => {
    const contentType = response.headers.get('content-type');
    if (response.ok) {
        if (contentType && contentType.includes('application/json')) {
            return response.json();
        }
        return response.text();
    }
    // Handle errors
    const errorData = contentType && contentType.includes('application/json')
        ? await response.json()
        : { message: await response.text() };

    throw new Error(errorData.message || `Request failed with status ${response.status}`);
};

const api = {
    /**
     * Registers a new user.
     * @param {string} fullName
     * @param {string} email
     * @param {string} password
     * @returns {Promise<object>}
     */
    signup: (fullName, email, password) => fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password }),
    }).then(handleResponse),

    /**
     * Logs a user in.
     * @param {string} email
     * @param {string} password
     * @returns {Promise<{token: string}>}
     */
    login: (email, password) => fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    }).then(handleResponse),

    /**
     * Sends a password reset request.
     * @param {string} email
     * @returns {Promise<object>}
     */
    forgotPassword: (email) => fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    }).then(handleResponse),

    /**
     * Resets the user's password using a token.
     * @param {string} token
     * @param {string} password
     * @returns {Promise<object>}
     */
    resetPassword: (token, password) => fetch(`/api/auth/reset-password/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
    }).then(handleResponse),


    /**
     * Fetches the current user's profile data.
     * Requires a valid auth token in localStorage.
     * @returns {Promise<object>}
     */
    getUserProfile: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/users/profile', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Updates the current user's profile data.
     * @param {object} profileData - The data to update (e.g., { fullName: 'New Name' })
     * @returns {Promise<object>}
     */
    updateUserProfile: (profileData) => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/users/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(profileData),
        }).then(handleResponse);
    },

    /**
     * Changes the current user's password.
     * @param {string} currentPassword
     * @param {string} newPassword
     * @returns {Promise<object>}
     */
    changePassword: (currentPassword, newPassword) => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/users/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ currentPassword, newPassword }),
        }).then(handleResponse);
    },

    /**
     * Uploads a new profile picture.
     * @param {File} file The image file to upload.
     * @returns {Promise<object>}
     */
    uploadProfilePicture: (file) => {
        const token = localStorage.getItem('authToken');
        const formData = new FormData();
        formData.append('avatar', file); // 'avatar' must match the field name in the backend (upload.single('avatar'))

        return fetch('/api/users/avatar', {
            method: 'POST',
            headers: {
                // Note: Don't set 'Content-Type' manually for FormData.
                // The browser will set it correctly, including the boundary.
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        }).then(handleResponse);
    },

    /**
     * Uploads a survey asset (logo or background image).
     * @param {File} file The image file to upload.
     * @returns {Promise<object>}
     */
    uploadSurveyAsset: (file) => {
        const token = localStorage.getItem('authToken');
        const formData = new FormData();
        formData.append('asset', file); // 'asset' must match the field name in the backend

        return fetch('/api/surveys/upload-asset', {
            method: 'POST',
            headers: {
                // Note: Don't set 'Content-Type' manually for FormData.
                // The browser will set it correctly, including the boundary.
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        }).then(handleResponse);
    },

    /**
     * Deletes the current user's account.
     * Requires a valid auth token.
     * @returns {Promise<object>}
     */
    deleteAccount: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/users/profile', {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches recent surveys for the dashboard.
     * Requires a valid auth token.
     * @returns {Promise<Array<object>>}
     */
    getRecentSurveys: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/surveys/recent', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches notifications for the dashboard.
     * Requires a valid auth token.
     * @returns {Promise<Array<object>>}
     */
    getNotifications: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/notifications', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches the top earners for the leaderboard.
     * Requires a valid auth token.
     * @returns {Promise<Array<object>>}
     */
    getLeaderboard: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/users/leaderboard', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches surveys created by the current user.
     * Requires a valid auth token.
     * @returns {Promise<Array<object>>}
     */
    getMySurveys: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/surveys/my-surveys', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Creates a new survey.
     * @param {object} surveyPayload
     * @returns {Promise<object>}
     */
    createSurvey: (surveyPayload) => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/surveys', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(surveyPayload),
        }).then(handleResponse);
    },

    /**
     * Updates an existing survey.
     * @param {string} surveyId
     * @param {object} surveyPayload
     * @returns {Promise<object>}
     */
    updateSurvey: (surveyId, surveyPayload) => {
        const token = localStorage.getItem('authToken');
        return fetch(`/api/surveys/${surveyId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(surveyPayload),
        }).then(handleResponse);
    },

    /**
     * Fetches a single survey's data for editing in the builder.
     * @param {string} surveyId
     * @returns {Promise<object|null>}
     */
    getSurveyForEdit: (surveyId) => {
        const token = localStorage.getItem('authToken');
        return fetch(`/api/surveys/${surveyId}/edit`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches the public details of a single survey.
     * @param {string} surveyId
     * @returns {Promise<object|null>}
     */
    getSurveyDetails: (surveyId) => {
        // This is a public endpoint, so no token is needed, but we include it if available
        // in case the endpoint becomes protected in the future.
        return fetch(`/api/surveys/${surveyId}`, {
            method: 'GET',
        }).then(handleResponse);
    },

    /**
     * Fetches a single survey's data for a user to take.
     * @param {string} surveyId
     * @returns {Promise<object|null>}
     */
    getSurveyForTaking: (surveyId, inviteToken = null) => {
        let url = `/api/surveys/${surveyId}/take`;
        if (inviteToken) {
            url += `?invite_token=${inviteToken}`;
        }
        // This endpoint is public for fetching survey structure, but backend will check status
        const token = localStorage.getItem('authToken');
        return fetch(url, {
            method: 'GET',
            headers: token ? {
                'Authorization': `Bearer ${token}`,
            } : {},
        }).then(handleResponse);
    },

    /**
     * Generates a new invite token for a survey.
     * @param {string} surveyId
     * @returns {Promise<object>}
     */
    generateInviteToken: (surveyId) => {
        const token = localStorage.getItem('authToken');
        return fetch(`/api/surveys/${surveyId}/generate-token`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Submits user responses for a survey.
     * Requires a valid auth token.
     * @param {string} surveyId
     * @param {Array<any>} answers
     * @returns {Promise<object>}
     */
    submitSurveyResponses: (surveyId, answers) => {
        const token = localStorage.getItem('authToken');
        return fetch(`/api/surveys/${surveyId}/submit`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ answers }),
        }).then(handleResponse);
    },

    /**
     * Fetches featured surveys for the homepage.
     * This is a public endpoint.
     * @returns {Promise<Array<object>>}
     */
    getFeaturedSurveys: () => {
        return fetch('/api/surveys/featured', {
            method: 'GET',
        }).then(handleResponse);
    },

    /**
     * Fetches analytics data for the responses over time chart.
     * Requires a valid auth token.
     * @returns {Promise<Array<object>>}
     */
    getResponsesOverTime: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/analytics/responses-over-time', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches analytics data for the survey status breakdown chart.
     * Requires a valid auth token.
     * @returns {Promise<Array<object>>}
     */
    getSurveyStatusBreakdown: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/analytics/survey-status-breakdown', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches aggregated analytics data for a single survey.
     * Requires a valid auth token and user must be the creator.
     * @param {string} surveyId
     * @returns {Promise<object>}
     */
    getSurveyAnalytics: (surveyId) => {
        const token = localStorage.getItem('authToken');
        return fetch(`/api/surveys/${surveyId}/analytics`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },

    /**
     * Fetches all available public surveys.
     * This is a public endpoint.
     * @returns {Promise<Array<object>>}
     */
    getAvailableSurveys: () => {
        return fetch('/api/surveys/available', {
            method: 'GET',
        }).then(handleResponse);
    },

    /**
     * Submits a withdrawal request.
     * @param {number} amount The amount to withdraw.
     * @param {string} method The withdrawal method (e.g., 'bank_transfer').
     * @param {object} details The details for the withdrawal method.
     * @returns {Promise<object>}
     */
    requestWithdrawal: (amount, method, details) => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/billing/request-withdrawal', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ amount, method, details }),
        }).then(handleResponse);
    },

    /**
     * Fetches the user's withdrawal history.
     * @returns {Promise<Array<object>>}
     */
    getWithdrawalHistory: () => {
        const token = localStorage.getItem('authToken');
        return fetch('/api/billing/history', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }).then(handleResponse);
    },
};

// Expose the api object globally
window.api = api;