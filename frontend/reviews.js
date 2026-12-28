
(() => {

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

    if (!productId || !/^\d+$/.test(productId)) return;

    const API_URL =
        `/api/products/${encodeURIComponent(productId)}/reviews`;

    let submitting = false;
    let initialized = false;
    let submitted = false;

    // ==============================
    // Authentication
    // ==============================

    function getSession() {

        try {

            const token = localStorage.getItem('token');

            const user = JSON.parse(
                localStorage.getItem('user')
            );

            if (!token || !user) return null;

            const payload = JSON.parse(
                atob(
                    token.split('.')[1]
                        .replace(/-/g, '+')
                        .replace(/_/g, '/')
                )
            );

            if (
                typeof payload.exp !== 'number' ||
                payload.exp * 1000 <= Date.now()
            ) {
                return null;
            }

            return { token, user };

        } catch {

            return null;

        }

    }

    function updateReviewForm() {

        const session = getSession();

        writeReview.hidden = !session;
        loginState.hidden = !!session;

        submitButton.disabled =
            !session || submitting || submitted;

    }

    // ==============================
    // Generate Stars
    // ==============================

    function createStars(rating) {

        const value = Math.max(
            0,
            Math.min(5, Math.round(Number(rating) || 0))
        );

        return '★'.repeat(value) +
               '☆'.repeat(5 - value);

    }

    // ==============================
    // Format Date
    // ==============================

    function formatDate(value) {

        if (!value) return '';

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

        reviewsStatus.textContent = 'Loading reviews...';
        reviewsStatus.className = '';

        retryButton.hidden = true;

        reviewsList.replaceChildren();

        document.getElementById('average-rating')
            .textContent = '—';

        document.getElementById('average-stars')
            .textContent = '';

        document.getElementById('reviews-count')
            .textContent = '';

        try {

            const response = await fetch(API_URL);

            if (!response.ok) {

                throw new Error(
                    'Request failed: ' + response.status
                );

            }

            const data = await response.json();

            const reviews = Array.isArray(data)
                ? data
                : data?.reviews;

            if (!Array.isArray(reviews)) {

                throw new Error('Invalid reviews response.');

            }

            renderReviews(reviews);

        } catch (error) {

            console.error(error);

            reviewsStatus.textContent =
                'Unable to load product reviews.';

            reviewsStatus.className = 'error-message';

            retryButton.hidden = false;

        }

    }

    // ==============================
    // Render Reviews
    // ==============================

    function renderReviews(reviews) {

        reviewsList.replaceChildren();

        const validReviews = reviews.filter(review => {

            const rating = Number(review.rating);

            return Number.isInteger(rating) &&
                   rating >= 1 &&
                   rating <= 5;

        });

        document.getElementById('reviews-count')
            .textContent = `${validReviews.length} review(s)`;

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

        const average = totalRating / validReviews.length;

        document.getElementById('average-rating')
            .textContent = average.toFixed(1) + ' / 5';

        document.getElementById('average-stars')
            .textContent = createStars(average);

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

        stars.textContent = createStars(review.rating);

        stars.setAttribute(
            'aria-label',
            `${review.rating} out of 5 stars`
        );

        const comment = document.createElement('p');
        comment.className = 'review-comment';

        comment.textContent = review.comment ?? '';

        card.append(header, stars, comment);

        return card;

    }

    // ==============================
    // Submit Review
    // ==============================

    reviewForm.addEventListener('submit', async event => {

        event.preventDefault();

        if (submitting || submitted) return;

        const session = getSession();

        if (!session) {

            updateReviewForm();
            return;

        }

        if (!reviewForm.reportValidity()) return;

        const formData = new FormData(reviewForm);

        const rating = Number(formData.get('rating'));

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

            reviewMessage.className = 'error-message';

            return;

        }

        submitting = true;

        submitButton.disabled = true;
        submitButton.textContent = 'Submitting...';

        reviewMessage.textContent = '';

        try {

            const response = await fetch(API_URL, {

                method: 'POST',

                headers: {

                    'Content-Type': 'application/json',

                    'Authorization':
                        'Bearer ' + session.token

                },

                body: JSON.stringify({

                    rating: rating,
                    comment: comment

                })

            });

            if (response.status === 401) {

                localStorage.removeItem('token');
                localStorage.removeItem('user');

                updateReviewForm();

                return;

            }

            if (response.status === 409) {

                submitted = true;

                reviewMessage.textContent =
                    'You may have already reviewed this product.';

                reviewMessage.className = 'error-message';

                return;

            }

            if (response.status === 403) {

                reviewMessage.textContent =
                    'You are not eligible to review this product.';

                reviewMessage.className = 'error-message';

                return;

            }

            if (!response.ok) {

                throw new Error(
                    'Request failed: ' + response.status
                );

            }

            submitted = true;

            reviewMessage.textContent =
                'Review submitted successfully!';

            reviewMessage.className = 'success-message';

            reviewForm.reset();

            await loadReviews();

        } catch (error) {

            console.error(error);

            reviewMessage.textContent =
                'Unable to confirm your review. ' +
                'Refresh the reviews before trying again.';

            reviewMessage.className = 'error-message';

        } finally {

            submitting = false;

            submitButton.textContent = 'Submit Review';

            updateReviewForm();

        }

    });

    // ==============================
    // Retry Reviews
    // ==============================

    retryButton.addEventListener('click', loadReviews);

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

    setInterval(updateReviewForm, 1000);

})();
