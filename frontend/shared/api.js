
(function () {
    'use strict';

    class ApiError extends Error {
        constructor(message, status, data = null) {
            super(message);
            this.name = 'ApiError';
            this.status = status;
            this.data = data;
        }
    }

    async function request(url, options = {}) {

        const {
            auth = false,
            headers: customHeaders,
            ...fetchOptions
        } = options;

        const target = new URL(
            url,
            window.location.origin
        );

        if (
            target.origin !== window.location.origin ||
            !target.pathname.startsWith('/api/')
        ) {
            throw new ApiError('Invalid API URL.', 0);
        }

        const headers = new Headers(customHeaders);

        headers.set('Accept', 'application/json');

        if (
            typeof fetchOptions.body === 'string' &&
            !headers.has('Content-Type')
        ) {
            headers.set(
                'Content-Type',
                'application/json'
            );
        }

        if (auth) {
            const token = ShopEaseAuth.getToken();

            if (!token) {
                ShopEaseAuth.clearSession();

                throw new ApiError(
                    'Login required.',
                    401
                );
            }

            headers.set(
                'Authorization',
                'Bearer ' + token
            );
        }

        let response;

        try {
            response = await fetch(target.href, {
                ...fetchOptions,
                headers,
                redirect: 'error'
            });

        } catch {
            throw new ApiError(
                'Unable to connect to the server.',
                0
            );
        }

        if (response.status === 401 && auth) {
            ShopEaseAuth.clearSession();
        }

        let data = null;

        if (response.status !== 204) {
            const contentType =
                response.headers.get('content-type') || '';

            if (contentType.includes('application/json')) {
                try {
                    data = await response.json();
                } catch {
                    throw new ApiError(
                        'Invalid server response.',
                        response.status
                    );
                }
            }
        }

        if (!response.ok) {
            const message =
                typeof data?.error === 'string'
                    ? data.error
                    : 'Request failed. Status: ' +
                      response.status;

            throw new ApiError(
                message,
                response.status,
                data
            );
        }

        return data;
    }

    function get(url, options = {}) {
        return request(url, {
            ...options,
            method: 'GET'
        });
    }

    function post(url, data, options = {}) {
        return request(url, {
            ...options,
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    function patch(url, data, options = {}) {
        return request(url, {
            ...options,
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    function remove(url, options = {}) {
        return request(url, {
            ...options,
            method: 'DELETE'
        });
    }

    window.ShopEaseAPI = Object.freeze({
        request,
        get,
        post,
        patch,
        remove,
        ApiError
    });

})();
