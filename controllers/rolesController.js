const Modification = require("../models/modificationModel");
const Role = require("../models/roleModel");
const HttpError = require("../models/error-model");
const User = require("../models/user-model");
const { NotFoundError } = require("../Utils/errors");

const getUserOrganizationRole = async (req, res, next) => {
  let modifications;
  const userid = req?.userData?.userId;
  const organizationId = req?.params?.organizationId;
  const userData = await User.findById(userid);
  try {
    const userRole = await Role.findOne({
      user: userid,
      organization: organizationId,
    })
      .populate("user")
      .populate("organization")
      .populate("assignedBeats");

    const organizationData = await User.findById(organizationId);

    if (!organizationData) {
      throw new NotFoundError("Invalid Organization Id");
    }

    res.status(200).json(userRole);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getUserOrganizationRole,
};
