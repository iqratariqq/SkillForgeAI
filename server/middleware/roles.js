export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. This route requires ${roles.join(' or ')} role access.`,
      });
    }
    next();
  };
};

export const requireApproved = () => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (req.user.approvalStatus === 'pending') {
      return res.status(403).json({
        error: 'Access denied. Your company account is pending admin approval.',
      });
    }
    if (req.user.approvalStatus === 'rejected') {
      return res.status(403).json({
        error: 'Access denied. Your company account registration was rejected.',
      });
    }
    if (req.user.approvalStatus !== 'active') {
      return res.status(403).json({ error: 'Access denied. Your account is not active.' });
    }
    next();
  };
};
