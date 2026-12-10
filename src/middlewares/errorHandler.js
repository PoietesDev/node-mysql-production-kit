const errorHandler = (err, req, res, _next) => {
  console.error('[ERROR]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error.'
  });
};

module.exports = errorHandler;