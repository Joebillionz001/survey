document.addEventListener('DOMContentLoaded', () => {
    console.log('Auth.js loaded.');

    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    const resetPasswordForm = document.getElementById('reset-password-form');
    const errorMessageDiv = document.getElementById('error-message');

    const displayError = (message) => {
        if (errorMessageDiv) {
            errorMessageDiv.textContent = message;
            errorMessageDiv.style.display = 'block';
        }
    };

    const clearError = () => {
        if (errorMessageDiv) {
            errorMessageDiv.textContent = '';
            errorMessageDiv.style.display = 'none';
        }
    };

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(String(email).toLowerCase());
    };

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearError();

            const email = loginForm.email.value;
            const password = loginForm.password.value;

            if (!email || !password) {
                return displayError('All fields are required.');
            }

            try {
                const response = await api.login(email, password);
                localStorage.setItem('authToken', response.token);
                window.location.href = 'dashboard.html';
            } catch (error) {
                displayError(error.message);
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearError();

            const fullName = registerForm.fullName.value;
            const email = registerForm.email.value;
            const password = registerForm.password.value;
            const confirmPassword = registerForm.confirmPassword.value;

            if (!fullName || !email || !password || !confirmPassword) {
                return displayError('All fields are required.');
            }

            if (!validateEmail(email)) {
                return displayError('Please enter a valid email address.');
            }

            if (password !== confirmPassword) {
                return displayError('Passwords do not match.');
            }

            if (password.length < 8) {
                return displayError('Password must be at least 8 characters long.');
            }

            try {
                const response = await api.signup(fullName, email, password);
                alert(response.message + ' Please log in.');
                window.location.href = 'login.html';
            } catch (error) {
                displayError(error.message);
            }
        });
    }

    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearError();

            const email = forgotPasswordForm.email.value;

            if (!validateEmail(email)) {
                return displayError('Please enter a valid email address.');
            }

            try {
                const response = await api.forgotPassword(email);
                // Show a success message instead of the form
                const formContainer = document.querySelector('.auth-form-container');
                formContainer.innerHTML = `<h2>Check Your Email</h2><p>${response.message}</p><p class="form-footer-text"><a href="login.html">Back to Login</a></p>`;
            } catch (error) {
                // This part is unlikely to be hit with the current mock, but good for future-proofing
                displayError('An unexpected error occurred. Please try again.');
            }
        });
    }

    if (resetPasswordForm) {
        resetPasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearError();

            const newPassword = document.getElementById('new-password').value;
            const confirmNewPassword = document.getElementById('confirm-new-password').value;

            if (!newPassword || !confirmNewPassword) {
                return displayError('All fields are required.');
            }

            if (newPassword !== confirmNewPassword) {
                return displayError('Passwords do not match.');
            }

            if (newPassword.length < 8) {
                return displayError('Password must be at least 8 characters long.');
            }

            const params = new URLSearchParams(window.location.search);
            const token = params.get('token');

            if (!token) {
                return displayError('No reset token found. Please request a new reset link.');
            }

            try {
                const response = await api.resetPassword(token, newPassword);
                alert(response.message);
                window.location.href = 'login.html';
            } catch (error) {
                displayError(error.message);
            }
        });
    }
});