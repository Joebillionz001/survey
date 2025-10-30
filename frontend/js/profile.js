document.addEventListener('DOMContentLoaded', async () => {
    // Protect this page
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
        alert('You must be logged in to view this page.');
        window.location.href = 'login.html';
        return; // Stop further execution
    }

    console.log('Profile.js loaded.');

    const profileView = document.getElementById('profile-view');
    const profileEditView = document.getElementById('profile-edit-view');
    const editProfileBtn = document.getElementById('edit-profile-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const editProfileForm = document.getElementById('edit-profile-form');

    const avatarUploadInput = document.getElementById('avatar-upload');
    const editProfileAvatar = document.getElementById('edit-profile-avatar');

    let currentUserProfile = null;

    function populateProfileData(userProfile) {
        document.getElementById('profile-avatar').src = userProfile.avatarUrl;
        document.getElementById('profile-name').textContent = userProfile.fullName;
        document.getElementById('profile-email').textContent = userProfile.email;
        document.getElementById('profile-surveys-taken').textContent = userProfile.surveysTaken;
        document.getElementById('profile-total-earnings').textContent = `₦${userProfile.earnings.toFixed(2)}`;
        document.getElementById('profile-ranking').textContent = userProfile.ranking;
    }

    function switchToEditMode() {
        if (!currentUserProfile) return;

        document.getElementById('edit-fullName').value = currentUserProfile.fullName;
        editProfileAvatar.src = currentUserProfile.avatarUrl;

        profileView.style.display = 'none';
        profileEditView.style.display = 'block';
    }

    function switchToViewMode() {
        profileEditView.style.display = 'none';
        profileView.style.display = 'block';
    }

    try {
        currentUserProfile = await api.getUserProfile();
        if (currentUserProfile) {
            populateProfileData(currentUserProfile);
        } else {
            throw new Error('User profile not found.');
        }
    } catch (error) {
        console.error('Failed to load user profile:', error);
        document.querySelector('.profile-container').innerHTML = '<h1>Error</h1><p>Could not load user profile. Please try again later.</p>';
    }

    if (editProfileBtn) {
        editProfileBtn.addEventListener('click', switchToEditMode);
    }

    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', switchToViewMode);
    }

    if (editProfileForm) {
        editProfileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newFullName = document.getElementById('edit-fullName').value;

            try {
                const response = await api.updateUserProfile({ fullName: newFullName });
                alert(response.message);
                // Update local profile object and re-populate data
                currentUserProfile.fullName = newFullName;
                populateProfileData(currentUserProfile);
                switchToViewMode();
            } catch (error) {
                alert(`Error updating profile: ${error.message}`);
            }
        });
    }

    if (avatarUploadInput) {
        avatarUploadInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Show a preview instantly
            const previewUrl = URL.createObjectURL(file);
            editProfileAvatar.src = previewUrl;

            try {
                // Upload the file to the backend
                const response = await api.uploadProfilePicture(file);
                alert(response.message);
                // Update the user's profile object with the new URL from the server
                currentUserProfile.avatarUrl = response.newAvatarUrl;
                // Also update the main profile view avatar
                document.getElementById('profile-avatar').src = response.newAvatarUrl;
            } catch (error) {
                alert(`Error uploading picture: ${error.message}`);
                // Revert to the old avatar on failure
                editProfileAvatar.src = currentUserProfile.avatarUrl;
            }
        });
    }

    // --- Password Change Logic ---
    const changePasswordForm = document.getElementById('change-password-form');
    const passwordErrorMessageDiv = document.getElementById('password-error-message');

    const displayPasswordError = (message) => {
        if (passwordErrorMessageDiv) {
            passwordErrorMessageDiv.textContent = message;
            passwordErrorMessageDiv.style.display = 'block';
        }
    };

    const clearPasswordError = () => {
        if (passwordErrorMessageDiv) {
            passwordErrorMessageDiv.textContent = '';
            passwordErrorMessageDiv.style.display = 'none';
        }
    };

    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearPasswordError();

            const currentPassword = document.getElementById('current-password').value;
            const newPassword = document.getElementById('new-password').value;
            const confirmNewPassword = document.getElementById('confirm-new-password').value;

            if (newPassword !== confirmNewPassword) {
                return displayPasswordError('New passwords do not match.');
            }
            if (newPassword.length < 8) {
                return displayPasswordError('New password must be at least 8 characters long.');
            }

            try {
                const response = await api.changePassword(currentPassword, newPassword);
                alert(response.message);
                changePasswordForm.reset();
                switchToViewMode();
            } catch (error) {
                displayPasswordError(error.message);
            }
        });
    }

    // --- Delete Account Logic ---
    const deleteAccountBtn = document.getElementById('delete-account-btn');
    if (deleteAccountBtn) {
        deleteAccountBtn.addEventListener('click', async () => {
            const confirmationText = 'DELETE';
            const firstConfirm = confirm('Are you absolutely sure you want to delete your account? This action cannot be undone.');

            if (firstConfirm) {
                const secondConfirm = prompt(`This is your final confirmation. To proceed, please type "${confirmationText}" in the box below.`);

                if (secondConfirm === confirmationText) {
                    try {
                        await api.deleteAccount();
                        localStorage.removeItem('authToken');
                        alert('Your account has been permanently deleted.');
                        window.location.href = 'index.html';
                    } catch (error) {
                        alert('There was an error deleting your account. Please try again.');
                    }
                } else {
                    alert('Account deletion cancelled. The text you entered did not match.');
                }
            }
        });
    }
});