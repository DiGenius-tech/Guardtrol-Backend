class CustomError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

class NotFoundError extends CustomError {
  constructor(message) {
    super(message, 404);
  }
}

class ValidationError extends CustomError {
  constructor(message) {
    super(message, 400);
  }
}

const errorHandler = (err, req, res, next) => {
  if (err instanceof CustomError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err?.statusCode) {
    return res.status(err?.statusCode).json({ error: err.message });
  }

  return res
    .status(500)
    .json({ error: err.message, message: "Internal Server Error" });
};

module.exports = {
  errorHandler,
  CustomError,
  NotFoundError,
  ValidationError,
};
