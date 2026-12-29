
(function () {
    'use strict';

    function getSession() {
        try {
            const token = localStorage.getItem('token');
            const user = JSON.parse(
                localStorage.getItem('user')
            );

            if (!token || !user?.full_name) {
                return null;
            }

            if (isTokenExpired(token)) {
                return null;
            }

            return { token, user };

        } catch {
            return null;
        }
    }

    function isTokenExpired(token) {
        try {
            const parts = token.split('.');

            if (parts.length !== 3) {
                return true;
            }

            const encoded = parts[1]
                .replace(/-/g, '+')
                .replace(/_/g, '/');

            const payload = JSON.parse(atob(encoded));

            return (
                typeof payload.exp !== 'number' ||
                !Number.isFinite(payload.exp) ||
                payload.exp * 1000 <= Date.now()
            );

        } catch {
            return true;
        }
    }

    function getToken() {
        return getSession()?.token || null;
    }

    function getUser() {
        return getSession()?.user || null;
    }

    function saveSession(token, user) {
        if (!token || !user?.full_name ||
            isTokenExpired(token)) {
            throw new Error('Invalid session data.');
        }

        clearSession();

        try {
            localStorage.setItem('token', token);

            localStorage.setItem(
                'user',
                JSON.stringify(user)
            );
        } catch (error) {
            clearSession();
            throw error;
        }
    }

    function clearSession() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
    }

    function isLoggedIn() {
        return getSession() !== null;
    }

    function logout() {
        clearSession();
        window.location.href = '/login.html';
    }

    window.ShopEaseAuth = Object.freeze({
        getSession,
        getToken,
        getUser,
        saveSession,
        clearSession,
        isTokenExpired,
        isLoggedIn,
        logout
    });

})();
