const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false });
  
  if (error) {
    const message = error.details.map((i) => i.message).join(', ');
    return res.status(400).json({ error: message });
  }
  
  req.body = value;
  next();
};

module.exports = validate;
