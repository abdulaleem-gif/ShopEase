function authorizeRoles(...allowedRoles) {

    return (req, res, next) => {

        // Check authentication
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication required'
            });
        }

        // Check user role
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                error: 'Access denied'
            });
        }

        next();
    };
}

module.exports = { authorizeRoles };