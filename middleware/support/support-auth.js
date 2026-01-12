const jwt = require("jsonwebtoken");
const HttpError = require("../../models/error-model");
const SupportUser = require("../../models/support-model");
const { GUARDTROL_SECRET_KEY } = require("../../Utils/constants");
const SECRET_KEY = "YOUR_SECRET_KEY";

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

    req.user = { supportUserId: decodedToken.supportUserId };

    let supportUser;
    try {
      supportUser = await SupportUser.findById(decodedToken.supportUserId);
    } catch (err) {
      throw new HttpError(
        "Fetching support User failed, please try again",
        500
      );
    }

    if (!supportUser) {
      throw new HttpError("User not found", 404);
    }

    req.user = supportUser;
    next();
  } catch (error) {
    console.error("Authentication Error:", error);
    return next(
      new HttpError(error.message || "Authentication failed", error.code || 401)
    );
  }
};

exports.validateToken = (req, res, next) => {
  const token = req.query.token || req.headers["authorization"];

  if (!token) {
    return res
      .status(401)
      .json({ message: "Access denied. No token provided." });
  }

  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(400).json({ message: "Invalid token." });
  }
};
