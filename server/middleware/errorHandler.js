module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err);
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "A record with that value already exists" });
  }
  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.message });
  }
  return res.status(err.status || 500).json({
    message: err.status ? err.message : "Server error",
  });
};