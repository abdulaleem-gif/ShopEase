const express = require('express');

const reviewController =
    require('../controllers/reviewController');

const {
    authenticate
} = require('../middlewares/authMiddleware');

const {
    authorizeRoles
} = require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('admin'));

router.get('/', reviewController.getAdminReviews);

module.exports = router;