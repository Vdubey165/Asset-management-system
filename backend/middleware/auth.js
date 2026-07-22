/**
 * Blocks the request unless there's a valid logged-in session.
 * Attaches nothing new - req.session.user is already set at login time.
 */
function isAuthenticated(req, res, next) {
    if (req.session && req.session.user) {
        return next();
    }
    return res.status(401).json({ success: false, message: 'Not logged in. Please login first.' });
}

/**
 * Restricts a route to specific roles, e.g. authorizeRoles('Admin')
 * or authorizeRoles('Admin', 'Asset Manager').
 * Must be used AFTER isAuthenticated.
 */
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        const userRole = req.session.user?.role;
        if (!userRole || !allowedRoles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Requires role: ${allowedRoles.join(' or ')}`
            });
        }
        next();
    };
}

module.exports = { isAuthenticated, authorizeRoles };
