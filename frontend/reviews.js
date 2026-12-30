
(() => {

    'use strict';

    const productId = new URLSearchParams(
        window.location.search
    ).get('id');

    const section = document.getElementById('reviews-section');
    const reviewsList = document.getElementById('reviews-list');
    const reviewsStatus = document.getElementById('reviews-status');
    const retryButton = document.getElementById('retry-reviews');

    const reviewForm = document.getElementById('review-form');
    const writeReview = document.getElementById('write-review');
    const loginState = document.getElementById('review-login-state');

    const submitButton = document.getElementById('submit-review');
    const reviewMessage = document.getElementById('review-message');

    const productDetails = document.getElementById('product-details');

    if (!productId || !/^\d+$/.test(productId)) {
        return;
    }

    const API_URL =
        `/api/products/${encodeURIComponent(productId)}/reviews`;

    let submitting = false;
    let initialized = false;
    let submitted = false;
    let loading = false;

    let previousToken = ShopEaseAuth.getToken();

    // ==============================
    // Authentication
    // ==============================

    function updateReviewForm() {

        const session = ShopEaseAuth.getSession();

        const isCustomer = session?.user?.role === 'customer';

        writeReview.hidden = !isCustomer;

        loginState.hidden = Boolean(session);

        submitButton.disabled =
            !isCustomer || submitting || submitted;

    }

    // ==============================
    // Generate Stars
    // ==============================

    function createStars(rating) {

        const value = Math.max(
            0,
            Math.min(
                5,
                Math.round(Number(rating) || 0)
            )
        );

        return '★'.repeat(value) +
               '☆'.repeat(5 - value);

    }

    // ==============================
    // Format Date
    // ==============================

    function formatDate(value) {

        if (!value) {
            return '';
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '';
        }

        return date.toLocaleDateString('en-US', {

            year: 'numeric',
            month: 'long',
            day: 'numeric'

        });

    }

    // ==============================
    // Load Reviews
    // ==============================

    async function loadReviews() {

        if (loading) {
            return;
        }

        loading = true;

        reviewsStatus.textContent =
            'Loading reviews...';

        reviewsStatus.className = '';

        retryButton.hidden = true;

        retryButton.disabled = true;

        reviewsList.replaceChildren();

        document.getElementById('average-rating')
            .textContent = '—';

        document.getElementById('average-stars')
            .textContent = '';

        document.getElementById('reviews-count')
            .textContent = '';

        try {

            const data = await ShopEaseAPI.get(
                API_URL
            );

            const reviews = Array.isArray(data)
                ? data
                : data?.reviews;

            if (!Array.isArray(reviews)) {

                throw new Error(
                    'Invalid reviews response.'
                );

            }

            renderReviews(reviews, data);

        } catch (error) {

            console.error(
                'Reviews loading failed:',
                error.status || 'Unknown error'
            );

            reviewsStatus.textContent =
                'Unable to load product reviews.';

            reviewsStatus.className =
                'error-message';

            retryButton.hidden = false;

        } finally {

            loading = false;

            retryButton.disabled = false;

        }

    }

    // ==============================
    // Render Reviews
    // ==============================

    function renderReviews(reviews, summary) {

        reviewsList.replaceChildren();

        const validReviews = reviews.filter(review => {

            if (!review) {
                return false;
            }

            const rating = Number(review.rating);

            return Number.isInteger(rating) &&
                   rating >= 1 &&
                   rating <= 5;

        });

        document.getElementById('reviews-count')
            .textContent =
                `${summary?.total_reviews ?? validReviews.length} review(s)`;

        if (validReviews.length === 0) {

            document.getElementById('average-rating')
                .textContent = '—';

            document.getElementById('average-stars')
                .textContent = '☆☆☆☆☆';

            reviewsStatus.textContent =
                'No reviews yet. Be the first to review this product.';

            return;

        }

        const totalRating = validReviews.reduce(

            (total, review) =>
                total + Number(review.rating),

            0

        );

        const average =
            Number(summary?.average_rating ?? (totalRating / validReviews.length));

        document.getElementById('average-rating')
            .textContent =
                average.toFixed(1) + ' / 5';

        document.getElementById('average-stars')
            .textContent =
                createStars(average);

        reviewsStatus.textContent = '';

        validReviews.forEach(review => {

            reviewsList.appendChild(
                createReviewCard(review)
            );

        });

    }

    // ==============================
    // Create Review Card
    // ==============================

    function createReviewCard(review) {

        const card = document.createElement('article');

        card.className = 'review-card';

        const header = document.createElement('div');

        header.className = 'review-header';

        const author = document.createElement('span');

        author.className = 'review-author';

        author.textContent =
            review.customer_name ??
            review.user?.full_name ??
            review.users?.full_name ??
            review.full_name ??
            'Customer';

        const date = document.createElement('span');

        date.className = 'review-date';

        date.textContent = formatDate(
            review.created_at ?? review.review_date
        );

        header.append(author, date);

        const stars = document.createElement('div');

        stars.className = 'review-stars';

        stars.textContent =
            createStars(review.rating);

        stars.setAttribute(
            'aria-label',
            `${review.rating} out of 5 stars`
        );

        const comment = document.createElement('p');

        comment.className = 'review-comment';

        comment.textContent =
            review.comment ?? '';

        card.append(
            header,
            stars,
            comment
        );

        return card;

    }

    // ==============================
    // Submit Review
    // ==============================

    reviewForm.addEventListener(
        'submit',
        async event => {

            event.preventDefault();

            if (submitting || submitted) {
                return;
            }

            const session = ShopEaseAuth.getSession();

            if (!session || session.user?.role !== 'customer') {

                updateReviewForm();

                return;

            }

            if (!reviewForm.reportValidity()) {
                return;
            }

            const formData = new FormData(reviewForm);

            const rating = Number(
                formData.get('rating')
            );

            const comment = String(
                formData.get('comment') || ''
            ).trim();

            if (
                !Number.isInteger(rating) ||
                rating < 1 ||
                rating > 5 ||
                !comment ||
                comment.length > 1000
            ) {

                reviewMessage.textContent =
                    'Please enter a valid rating and comment.';

                reviewMessage.className =
                    'error-message';

                return;

            }

            submitting = true;

            submitButton.disabled = true;

            submitButton.textContent =
                'Submitting...';

            reviewMessage.textContent = '';

            try {

                await ShopEaseAPI.post(
                    API_URL,
                    {
                        rating,
                        comment
                    },
                    {
                        auth: true
                    }
                );

                if (
                    ShopEaseAuth.getToken() !== session.token
                ) {

                    return;

                }

                submitted = true;

                reviewMessage.textContent =
                    'Review submitted successfully!';

                reviewMessage.className =
                    'success-message';

                reviewForm.reset();

                await loadReviews();

            } catch (error) {

                if (error.status === 401) {

                    ShopEaseNavbar.updateNavigation();

                    updateReviewForm();

                    return;

                }

                if (
                    ShopEaseAuth.getToken() !== session.token
                ) {

                    return;

                }

                if (error.status === 409) {

                    submitted = true;

                    reviewMessage.textContent =
                        'You may have already reviewed this product.';

                } else if (error.status === 403) {

                    reviewMessage.textContent =
                        'You are not eligible to review this product.';

                } else {

                    reviewMessage.textContent =
                        'Unable to confirm your review. ' +
                        'Refresh the reviews before trying again.';

                }

                reviewMessage.className =
                    'error-message';

            } finally {

                submitting = false;

                submitButton.textContent =
                    'Submit Review';

                checkReviewSession();

                updateReviewForm();

            }

        }
    );

    // ==============================
    // Session Monitoring
    // ==============================

    function checkReviewSession() {

        const token = ShopEaseAuth.getToken();

        if (token !== previousToken) {

            previousToken = token;

            submitted = false;

            reviewForm.reset();

            reviewMessage.textContent = '';

            reviewMessage.className = '';

        }

        updateReviewForm();

    }

    // ==============================
    // Retry Reviews
    // ==============================

    retryButton.addEventListener(
        'click',
        loadReviews
    );

    // ==============================
    // Initialize Reviews
    // ==============================

    function initializeReviews() {

        if (productDetails.hidden) {

            section.hidden = true;

            return;

        }

        section.hidden = false;

        if (!initialized) {

            initialized = true;

            updateReviewForm();

            loadReviews();

        }

    }

    const observer = new MutationObserver(
        initializeReviews
    );

    observer.observe(productDetails, {

        attributes: true,

        attributeFilter: ['hidden']

    });

    initializeReviews();

    setInterval(checkReviewSession, 1000);

    window.addEventListener(
        'storage',
        checkReviewSession
    );

    window.addEventListener(
        'pageshow',
        checkReviewSession
    );

})();
