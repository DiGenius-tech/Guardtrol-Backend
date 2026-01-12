const jwt = require("jsonwebtoken");
const HttpError = require("../models/error-model");
const User = require("../models/user-model");
const { GUARDTROL_SECRET_KEY } = require("../Utils/constants");

module.exports = async (req, res, next) => {
  if (req.headers.origin) {
    res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  try {
    const authorizationHeader = req.headers.authorization;
    if (!authorizationHeader) {
      throw new HttpError("Authorization Failed: No token provided", 401);
    }

    const token = authorizationHeader.split(" ")[1];
    if (!token) {
      throw new HttpError("Authorization Failed: Token missing", 401);
    }

    let decodedToken;
    try {
      decodedToken = jwt.verify(token, GUARDTROL_SECRET_KEY);
    } catch (err) {
      throw new HttpError("Authorization Failed: Invalid token", 401);
    }

    req.userData = { userId: decodedToken.userId, email: decodedToken.email};

    let user;
    try {
      user = await User.findById(decodedToken.userId);
    } catch (err) {
      throw new HttpError("Fetching user failed, please try again", 500);
    }

    if (!user) {
      throw new HttpError("User not found", 404);
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication Error:", error);
    return next(
      new HttpError(error.message || "Authentication failed", error.code || 401)
    );
  }
};
