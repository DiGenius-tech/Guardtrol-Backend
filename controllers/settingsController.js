const User = require("../models/user-model");
const path = require("path");
const Log = require("../models/log-model");

const Update__USER__PERSONAL__INFO__POST = async (req, res) => {
  try {
    const { email, phone, address, name, countryCode } = req.body;
    const { user } = req;
    const userid = req?.userData?.userId;

    const existingUserWithEmail = await User.findOne({ email: email });

    if (existingUserWithEmail && existingUserWithEmail.id !== user.id) {
      return res.status(400).json({
        status: "error",
        error: "Email already exists for a different user",
      });
    }

    const userData = await User.findById(user.id);
    userData.email = email;
    userData.address = address;
    userData.phone = phone;
    userData.name = name;
    userData.countryCode = countryCode;

    userData.save();

    await Log.create({
      user: userid,
      message: `User info was updated`,
      type: "Account Action",
    });
    return res.json(userData);
  } catch (error) {
    console.error("Error fetching updating user:", error);
    return res
      .status(500)
      .json({ status: "error", error: "Internal server error" });
  }
};

const Update__USER__PERSONAL__IMAGE__PUT = async (req, res, next) => {
  try {
    const userid = req?.userData?.userId;

    if (!req.file) {
      return res
        .status(400)
        .json({ status: "error", error: "No file uploaded" });
    }

    const fileUrl = `uploads/users/profiles/${req.file.filename}`;

    if (!fileUrl) {
      return res
        .status(400)
        .json({ status: "error", error: "File URL generation failed" });
    }

    await User.findByIdAndUpdate(userid, { image: fileUrl });

    const userData = await User.findById(userid);

    await Log.create({
      user: userid,
      message: `Profile image was updated`,
      type: "Account Action",
    });

    return res.status(200).json(userData);
  } catch (error) {
    console.error("Error updating user image:", error);
    return res
      .status(500)
      .json({ status: "error", error: "Internal server error" });
  }
};

module.exports = {
  Update__USER__PERSONAL__INFO__POST,
  Update__USER__PERSONAL__IMAGE__PUT,
};
