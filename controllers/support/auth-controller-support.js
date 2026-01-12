const HttpError = require("../../models/error-model");
const bcrypt = require("bcryptjs");
const SupportUser = require("../../models/support-model");
const { ValidationError, NotFoundError } = require("../../Utils/errors");
const jwt = require("jsonwebtoken");
const { GUARDTROL_SECRET_KEY } = require("../../Utils/constants");

const SignIn = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const existingSupportUser = await SupportUser.findOne({ email });

    if (!existingSupportUser) {
      throw new NotFoundError("No support user Exists For This Email Address");
    }

    if (!existingSupportUser.password) {
      throw new ValidationError("Invalid Password");
    }

    const isValidPassword = await bcrypt.compare(
      password,
      existingSupportUser.password
    );

    if (!isValidPassword) {
      throw new ValidationError("Incorrect Password");
    }

    const token = jwt.sign(
      {
        supportUserId: existingSupportUser.id,
        email: existingSupportUser.email,
      },
      GUARDTROL_SECRET_KEY
    );

    res.status(200).json({
      token,
      _id: existingSupportUser._id,
      email: existingSupportUser.email,
      emailverified: existingSupportUser.emailverified,
      phone: existingSupportUser.phone,
      address: existingSupportUser.address,
      name: existingSupportUser.name,
      role: existingSupportUser.role,
      image: existingSupportUser.image,
      emailverified: existingSupportUser.emailverified,
    });
  } catch (error) {
    next(error);
  }
};

const GenerateClientAuthToken = async (req, res, next) => {
  const { supportUserId, organizationId } = req.body;

  try {
    const token = jwt.sign(
      {
        supportUserId,
        userId: organizationId,
      },
      GUARDTROL_SECRET_KEY
    );

    res.status(200).json({
      token,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  SignIn,
  GenerateClientAuthToken,
};
