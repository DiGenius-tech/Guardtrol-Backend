const express = require("express");
const bodyParser = require("body-parser");
const User = require("../../models/user-model");
const Role = require("../../models/roleModel");
const HttpError = require("../../models/error-model");
const mailer = require("../../Emails/EmailController");
const GuardModel = require("../../models/GuardModel");
const bcrypt = require("bcryptjs");
const Log = require("../../models/log-model");
const BeatModel = require("../../models/BeatModel");
const {
  sendNotificationMail,
  sendWelcomeMail,
} = require("../../Emails/mail-service");
const { NotFoundError } = require("../../Utils/errors");
const Support = require("../../models/support-model");

const app = express();
app.use(bodyParser.json());

const AddOrganization = async (req, res, next) => {
  try {
    const hashedPassword = await bcrypt.hash(req.body.password, 12);

    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      return next(
        new HttpError("This user already exists, login instead", 500)
      );
    }

    const user = new User({
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      address: req.body.address,
      isOwner: true,
      password: hashedPassword,
    });

    const newUserRole = new Role({
      name: "Owner",
      user: user._id,
      organization: user._id,
    });

    await newUserRole.save();
    user.roles = [newUserRole._id];
    user.organization = user._id;

    const savedUser = await user.save();

    await sendWelcomeMail({ name: user.name, email: user.email });

    const userdata = await User.findById(savedUser._id)
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      });

    res.status(201).json(userdata);
  } catch (error) {
    console.error("User creation Failed", error);
    return next(new HttpError("User creation Failed: " + error.message, 500));
  }
};

const EditOrganization = async (req, res, next) => {
  const organizationId = req.params.organizationId;

  const organizationData = req.body;

  let editedOrganization;
  try {
    editedOrganization = await User.findById(organizationId);
  } catch (error) {
    throw error;
  }
  if (!editedOrganization) {
    throw new NotFoundError("Invalid Organization");
  }

  try {
    editedOrganization.name = organizationData.name;
    editedOrganization.email = organizationData.email;
    editedOrganization.address = organizationData.address;
    editedOrganization.whatsappNumber = organizationData.whatsappNumber;

    if (organizationData.password) {
      const hashedPassword = await bcrypt.hash(organizationData.password, 12);
      editedOrganization.password = hashedPassword;
      editedOrganization.whatsappNumber = organizationData.whatsappNumber;
    }

    if (req.file?.filename) {
      const fileUrl = `uploads/users/profiles/${req.file?.filename}`;

      if (!fileUrl) {
        return res
          .status(400)
          .json({ status: "error", error: "File URL generation failed" });
      }
      editedOrganization.image = fileUrl;
    }

    await editedOrganization.save();

    // await Log.create({
    //   organization: organizationId,
    //   message: `User: ${editedUser.name} was updated`,
    //   type: "User Action",
    // });

    res.status(201).json({ success: true });
  } catch (error) {
    return next(error);
  }
};

const ResetOrganizationPassword = async (req, res, next) => {
  const organizationId = req.params.organizationId;
  const organizationData = req.body;

  let editedOrganization;
  try {
    editedOrganization = await User.findById(organizationId);
  } catch (error) {
    throw error;
  }

  if (!editedOrganization) {
    throw new NotFoundError("Invalid Organization");
  }

  try {
    const hashedPassword = await bcrypt.hash(organizationData.newPassword, 12);

    editedOrganization.password = hashedPassword;
    await editedOrganization.save();

    // await Log.create({
    //   organization: organizationId,
    //   message: `User: ${editedUser.name} was updated`,
    //   type: "User Action",
    // });

    res.status(201).json({ success: true });
  } catch (error) {
    return next(error);
  }
};

const GetOrganizations = async (req, res, next) => {
  const {
    organization,
    page = 1,
    limit = 10,
    isOwner,
    search,
    status,
    sortOrder = -1,
    subscriptionStatus,
    sortBy = "name", // Default sort field
  } = req.query;

  const userid = req?.user._id;

  const matchConditions = {};

  if (organization) {
    matchConditions.user = organization;
  }

  if (status) {
    if (status === "disabled") {
      matchConditions.status = { $ne: "enabled" };
    } else {
      matchConditions.status = status;
    }
  }

  if (isOwner) {
    matchConditions.isOwner = isOwner;
  }

  if (search) {
    const searchRegex = new RegExp(search, "i"); // 'i' for case-insensitive
    matchConditions.$or = [
      { email: searchRegex },
      { phone: searchRegex },
      { name: searchRegex },
    ];
  }
  let sortCondition = {};

  if (sortOrder && sortBy) {
    sortCondition[sortBy] = Number(sortOrder);
  }

  try {
    const users = await User.find(matchConditions)
      .sort(sortCondition)
      .populate("beats")
      .populate("guards")
      .populate("roles")
      .populate({
        path: "subscriptions",
        model: "Subscription",
      })
      .populate({
        path: "roles",
        populate: {
          path: "assignedBeats",
        },
      });

    let filteredUsers = users;

    if (subscriptionStatus) {
      filteredUsers = users.filter((user) => {
        const now = new Date();

        const hasActiveSubscription = user.subscriptions.some(
          (sub) =>
            sub.startsAt &&
            sub.expiresat &&
            new Date(sub.startsAt) < now &&
            new Date(sub.expiresat) > now &&
            sub.plan !== "free trial"
        );

        const hasDemoSubscription = user.subscriptions.some(
          (sub) =>
            sub.startsAt &&
            sub.expiresat &&
            new Date(sub.startsAt) < now &&
            new Date(sub.expiresat) > now &&
            sub.plan === "free trial"
        );

        if (subscriptionStatus === "active") {
          // Check if user has any active subscription
          return hasActiveSubscription;
        } else if (subscriptionStatus === "inactive") {
          // Check if user does NOT have any active subscription
          return !hasActiveSubscription;
        } else if (subscriptionStatus === "demo") {
          // Check if user has an active free trial subscription
          return hasDemoSubscription;
        }

        return false;
      });
    }

    const totalUsers = filteredUsers.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + Number(limit);
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

    if (paginatedUsers.length === 0) {
      return res.json({
        data: [],
        total: 0,
        page: Number(page),
        limit: Number(limit),
      });
    }

    return res.json({
      data: paginatedUsers,
      total: totalUsers,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.error(error);
    return next(new HttpError("Could not fetch users: " + error.message, 500));
  }
};

const GetOrganizationById = async (req, res, next) => {
  const organizationId = req.params.organizationId;

  let organization;

  try {
    organization = await User.findById(organizationId)
      .populate("beats")
      .populate("guards")
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "assignedBeats",
        },
      });

    if (!organization) {
      return next(new HttpError("Invalid User", 401));
    }

    return res.json(organization);
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

const DeleteGuardsAssigned = async (req, res, next) => {
  const organizationId = req?.query?.organization;
  const userid = req?.user._id;
  const { userData } = req.body;
  let user;
  try {
    user = await User.findById(userid);
  } catch (error) {
    return next(new HttpError("Could Not Connect " + error, 401));
  }
  if (!user) {
    return next(new HttpError("Invalid User", 401));
  }
  let thisUser;
  try {
    thisUser = await User.findById(userData._id);
  } catch (error) {
    return next(new HttpError("Could Not Connect " + error, 401));
  }
  if (!thisUser) {
    return next(new HttpError("User Not Found", 401));
  }

  try {
    thisUser.guards = [];
    await thisUser.save();
    await sendNotificationMail({
      email: user.email,
      name: user.name,
      header: `${userData.guards.length} Guard${
        userData.guards.length > 1 ? "s" : ""
      } ${userData.guards.length > 1 ? "Were" : "Was"} Deleted from ${
        userData.name
      } User`,
      subject: `${userData.guards.length} Guard${
        userData.guards.length > 1 ? "s" : ""
      } ${userData.guards.length > 1 ? "Were" : "Was"} Deleted From User!`,
      message1: `${userData.guards.length} Guard${
        userData.guards.length > 1 ? "s" : ""
      } ${userData.guards.length > 1 ? "Were" : "Was"} Deleted From ${
        userData.name
      }`,
      message2:
        "If you did not perform this action, don't hesitate to reach out to our support team",
      title: `${userData.guards.length} Guard${
        userData.guards.length > 1 ? "s" : ""
      } Deleted From User`,
    });
    res.status(201).json({
      message: `All Assigned Guards Have Been Deleted From ${userData.name}`,
    });
  } catch (error) {
    return next(new HttpError("Could not Delete guards " + error, 500));
  }
};

const DeleteOrganization = async (req, res, next) => {
  const userDataId = req?.user._id;
  const organizationId = req?.params?.organizationId;
  try {
    const userData = await User.findById(userDataId);
    const organization = await User.findById(organizationId);

    if (!userData) {
      return next(new HttpError("User Not Found ", 401));
    }

    if (!userData.organization === organizationId) {
      return next(new HttpError("Not authorized to delete this user", 403));
    }

    const isDirectCreator =
      userData?.organization?.toString() === organizationId;

    await User.findByIdAndUpdate(organizationId, {
      $pull: { users: userDataId },
    });

    await Role.findOneAndDelete({
      user: userDataId,
      organization: organizationId,
    });

    if (isDirectCreator) {
      await User.deleteOne({ _id: userDataId });
    }

    await Log.create({
      user: organizationId,
      message: `User: ${userData.name} was deleted`,
      type: "User Action",
    });

    res
      .status(201)
      .json({ message: "User Deleted Successfully", status: true });
  } catch (err) {
    return next(new HttpError("Error Deleting User " + err, 401));
  }
};

const toggleOrganizationStatus = async (req, res, next) => {
  const userDataId = req?.user._id;
  const organizationId = req?.params?.organizationId;
  try {
    console.log(organizationId);
    const userData = await Support.findById(userDataId);
    const organizationData = await User.findById(organizationId);

    if (!userData) {
      return next(new HttpError("User Not Found ", 401));
    }
    console.log(organizationData);
    await User.findByIdAndUpdate(organizationId, {
      status: req.body.status,
    });
    console.log(organizationData);

    await Log.create({
      user: organizationId,
      performedBy: userDataId,
      message: `User: ${userData.name} status was updated`,
      type: "User Action",
    });

    res
      .status(201)
      .json({ message: "User status updated successfully", status: true });
  } catch (err) {
    return next(new HttpError("Error updating User " + err, 401));
  }
};

exports.AddOrganization = AddOrganization;
exports.GetOrganizationById = GetOrganizationById;
exports.GetOrganizations = GetOrganizations;
exports.DeleteGuardsAssigned = DeleteGuardsAssigned;
exports.DeleteOrganization = DeleteOrganization;
exports.ResetOrganizationPassword = ResetOrganizationPassword;
exports.EditOrganization = EditOrganization;
exports.toggleOrganizationStatus = toggleOrganizationStatus;
