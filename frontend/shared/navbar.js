
(function () {
    'use strict';

    let initialized = false;

    function setVisible(element, visible) {
        if (!element) {
            return;
        }

        element.hidden = !visible;

        element.style.display =
            visible ? '' : 'none';
    }

    function updateNavigation() {

        const session = ShopEaseAuth.getSession();
        const loggedIn = session !== null;

        const loginLink =
            document.getElementById('login-link');

        const registerLink =
            document.getElementById('register-link');

        const userName =
            document.getElementById('user-name');

        const logoutLink =
            document.getElementById('logout-link');

        const ordersLink =
            document.getElementById('orders-link');

        const createAccount =
            document.getElementById('create-account');

        const viewOrders =
            document.getElementById('view-orders');

        setVisible(loginLink, !loggedIn);
        setVisible(registerLink, !loggedIn);
        setVisible(createAccount, !loggedIn);

        setVisible(userName, loggedIn);
        setVisible(logoutLink, loggedIn);
        setVisible(ordersLink, loggedIn);
        setVisible(viewOrders, loggedIn);

        if (userName) {
            userName.textContent = loggedIn
                ? 'Welcome, ' + session.user.full_name
                : '';
        }
    }

    function initialize() {

        if (initialized) {
            updateNavigation();
            return;
        }

        initialized = true;

        const logoutLink =
            document.getElementById('logout-link');

        if (logoutLink) {
            logoutLink.addEventListener(
                'click',
                function (event) {
                    event.preventDefault();
                    ShopEaseAuth.logout();
                }
            );
        }

        updateNavigation();

        window.addEventListener(
            'storage',
            updateNavigation
        );

        window.addEventListener(
            'pageshow',
            updateNavigation
        );

        window.setInterval(
            updateNavigation,
            1000
        );
    }

    window.ShopEaseNavbar = Object.freeze({
        initialize,
        updateNavigation,
        setVisible
    });

})();
