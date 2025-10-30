document.addEventListener('DOMContentLoaded', () => {
    console.log('Survey Africa main.js loaded.');

    const headerPlaceholder = document.getElementById('main-header');
    const footerPlaceholder = document.getElementById('main-footer');

    const authToken = localStorage.getItem('authToken');

    if (headerPlaceholder) {
        const navActionsHTML = authToken
            ? `
                <a href="dashboard.html" class="btn btn-secondary">Dashboard</a>
                <a href="#" id="logout-link" class="btn btn-primary">Logout</a>
            `
            : `
                <a href="login.html" class="btn btn-secondary">Login</a>
                <a href="signup.html" class="btn btn-primary">Sign Up</a>
            `;

        headerPlaceholder.innerHTML = `
            <div class="nav-container">
                <a href="index.html" class="nav-logo">Survey Africa</a>
                <nav class="main-nav">
                    <a href="index.html">Home</a>
                    <a href="about.html">About</a>
                    <a href="contact.html">Contact</a>
                </nav>
                <div class="nav-actions">
                    ${navActionsHTML}
                </div>
            </div>
        `;

        if (authToken) {
            const logoutLink = document.getElementById('logout-link');
            if (logoutLink) {
                logoutLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    localStorage.removeItem('authToken');
                    alert('You have been logged out.');
                    window.location.href = 'login.html';
                });
            }
        }
    }

    if (footerPlaceholder) {
        footerPlaceholder.innerHTML = `
            <p>&copy; 2025 Survey Africa | Powered by <span class="codex-logo">Code <span class="codex-x">X</span></span> — Innovation for a Smarter Continent</p>
        `;
    }
});