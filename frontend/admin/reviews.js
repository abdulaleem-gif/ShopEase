"use strict";

const reviewsTable =
    document.getElementById("reviewsTable");

const refreshReviewsBtn =
    document.getElementById("refreshReviewsBtn");

async function loadReviews() {

    refreshReviewsBtn.disabled = true;

    showStatus("Loading reviews...");

    try {
        const data = await apiRequest("/admin/reviews");

        if (!Array.isArray(data?.reviews)) {
            throw new Error("Invalid reviews response.");
        }

        reviewsTable.replaceChildren();

        if (data.reviews.length === 0) {

            showTableMessage(
                reviewsTable,
                5,
                "No reviews found."
            );
        }

        for (const review of data.reviews) {

            const row = document.createElement("tr");

            row.appendChild(
                createCell(review.review_id)
            );

            row.appendChild(
                createCell(review.products?.product_name)
            );

            row.appendChild(
                createCell(`${review.rating}/5`)
            );

            row.appendChild(
                createCell(review.comment || "No comment")
            );

            row.appendChild(
                createCell(formatDate(review.review_date))
            );

            reviewsTable.appendChild(row);
        }

        hideStatus();

    } catch (error) {

        showStatus(error.message, "error");

        showTableMessage(
            reviewsTable,
            5,
            "Unable to load reviews."
        );

    } finally {
        refreshReviewsBtn.disabled = false;
    }
}

document.addEventListener("DOMContentLoaded", async () => {

    if (!(await verifyAdminAccess())) return;

    refreshReviewsBtn.addEventListener(
        "click",
        loadReviews
    );

    await loadReviews();
});