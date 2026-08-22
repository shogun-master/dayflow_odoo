exports.protect = (req, res, next) => {
  // Placeholder - auth middleware will be implemented later
  next();
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    // Placeholder - role middleware will be implemented later
    next();
  };
};