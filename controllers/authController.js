const Card = require("../models/card");
const HttpError = require("../models/error-model");
const User = require("../models/user-model");
const bcrypt = require("bcryptjs");
const { GUARDTROL_SECRET_KEY } = require("../Utils/constants");
const Support = require("../models/support-model");
const jwt = require("jsonwebtoken");

const Change_Password__USER__Put = async (req, res) => {
  try {
    const { currentPassword, newPassword, email } = req.body;
    const userData = req.user;
    console.log(userData);
    const user = await User.findOne({ email: userData.email });

    let isValidPassword = false;
    if (null === user.password || !user.password) {
      isValidPassword = true; //for google users who wants to add a password
    } else {
      try {
        isValidPassword = await bcrypt.compare(currentPassword, user.password);
      } catch (error) {
        const err = new HttpError("There Was An Error " + error, 500);
        return next(err);
      }
    }
    //isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (isValidPassword) {
      const hashedPassword = await bcrypt.hash(newPassword, 12);
      user.password = hashedPassword;
      user.save();
      return res.json({ status: "success" });
    } else {
      return res
        .status(401)
        .json({ status: "error", error: "Invalid Password" });
    }
  } catch (error) {
    console.error("Error fetching cards:", error);
    return res
      .status(500)
      .json({ status: "error", error: "Internal server error" });
  }
};

const ValidateClientAuthToken = async (req, res, next) => {
  const { support_token } = req.params;
  try {
    if (!support_token) {
      throw new HttpError("Invalid support token", 401);
    }
    let decodedToken;

    decodedToken = jwt.verify(support_token, GUARDTROL_SECRET_KEY);
    console.log(decodedToken);

    if (!decodedToken) {
      throw new HttpError("Invalid support token", 401);
    }

    console.log(decodedToken);
    const supportUserData = await Support.findById(decodedToken?.supportUserId);
    const clientUserData = await User.findById(decodedToken?.userId)
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      });

    console.log(clientUserData);
    res.status(200).json({
      supportUserData,
      clientUserData: {
        ...clientUserData._doc,
        token: support_token,
        password: null,
        roles: clientUserData?.roles?.filter((ro) => ro?.organization),
      },
    });
  } catch (error) {
    next(error);
  }
};
module.exports = {
  Change_Password__USER__Put,
  ValidateClientAuthToken,
};
