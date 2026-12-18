module.exports = (err, req, res, next) => {
  console.error(err);

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Conflict: Unique constraint failed' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Not Found: Record to update/delete does not exist' });
  }

  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  
  res.status(status).json({ error: message });
};
