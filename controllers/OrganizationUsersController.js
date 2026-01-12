const express = require("express");
const bodyParser = require("body-parser");
const User = require("../models/user-model");
const Role = require("../models/roleModel");
const HttpError = require("../models/error-model");
const mailer = require("../Emails/EmailController");
const GuardModel = require("../models/GuardModel");
const bcrypt = require("bcryptjs");
const Log = require("../models/log-model");
const BeatModel = require("../models/BeatModel");
const { sendNotificationMail } = require("../Emails/mail-service");

const app = express();
app.use(bodyParser.json());

const AddUser = async (req, res, next) => {
  const organizationId = req?.query?.organization;
  const userid = req?.userData?.userId;

  const userData = req.body;
  let organization;

  try {
    organization = await User.findById(organizationId);
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
  if (!organization) {
    return next(new HttpError("Invalid Organization", 401));
  }

  let existingUser;
  try {
    existingUser = await User.findOne({ email: userData.email });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Error fetching user: " + error, 500));
  }

  if (existingUser) {
    if (!organization.users.includes(existingUser._id)) {
      try {
        const newUserRole = new Role({
          name: userData.role,
          user: existingUser._id,
          assignedBeats: userData.assignedBeats,
          organization: organization._id,
        });

        existingUser.roles = [...existingUser.roles, newUserRole._id];

        organization.users = [...organization.users, existingUser._id];
        await existingUser.save();
        await newUserRole.save();
        await organization.save();
        await Log.create({
          user: userid,
          message: `User: ${existingUser.name} was added to your organization and assigned a new role`,
          type: "User Action",
        });

        await sendNotificationMail({
          email: existingUser.email,
          name: existingUser.name,
          header: `New Role Assigned!`,
          subject: `New Role Assigned!`,
          message1: `You have been assigned a new role in ${organization.name}.`,
          message2:
            "If you encounter any inconvenience, don't hesitate to reach out to our support team",
          title: `New Role Assigned`,
        });

        return res.status(201).json({ status: true });
      } catch (error) {
        console.log(error);
      }
    } else {
      console.log("Error fetching user");
      return next(new HttpError("Error fetching user"));
    }
  }

  const hashedPassword = await bcrypt.hash(userData.password, 12);

  try {
    const newUser = new User({
      name: userData.name,
      address: userData.address,
      email: userData.email,
      roles: [],
      password: hashedPassword,
      whatsappNumber: userData.whatsappNumber,
      organization: organizationId,
      subAccount: true,
      description: userData.description,
    });

    const newUserRole = new Role({
      name: userData.role,
      user: newUser._id,
      assignedBeats: userData.assignedBeats,
      organization: organizationId,
    });

    newUser.roles = [newUserRole];
    await newUserRole.save();

    const savedUser = await newUser.save();
    organization.users = [...organization.users, savedUser._id];

    await organization.save();
    await Log.create({
      user: userid,
      message: `User: ${newUser.name} was created`,
      type: "User Action",
    });

    await sendNotificationMail({
      email: organization.email,
      name: organization.name,
      header: `1 New User Added!`,
      subject: `1 New User Added!`,
      message1: `1 new User, (${newUser.name}) has been added to your company instance.`,
      message2:
        "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
      title: `1 New User Has Been Added`,
    });

    res.status(201).json({ status: true });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could not create userData " + error, 500));
  }
};

const EditUser = async (req, res, next) => {
  const organizationId = req.params.organizationid;
  const organizationUserId = req.params.userid;
  const userData = req.body;

  let editedUser;
  try {
    editedUser = await User.findById(organizationUserId);
  } catch (error) {
    return next(new HttpError("Could Not Connect " + error, 401));
  }
  if (!editedUser) {
    return next(new HttpError("User Not Found", 401));
  }

  const isDirectCreator =
    editedUser?.organization?.toString() === organizationId;

  const userRoleData = await Role.findOne({
    user: organizationUserId,
    organization: organizationId,
  });

  try {
    if (isDirectCreator) {
      editedUser.name = userData.name;
      editedUser.email = userData.email;
      editedUser.address = userData.address;
      editedUser.whatsappNumber = userData.whatsappNumber;

      if (userData.password) {
        const hashedPassword = await bcrypt.hash(userData.password, 12);
        editedUser.password = hashedPassword;
      }
      editedUser.whatsappNumber = userData.whatsappNumber;
      editedUser.description = userData.description;
    }
    // Always allow editing assigned beats
    userRoleData.assignedBeats = userData.assignedBeats;
    userRoleData.name = userData.role;
    userRoleData.save();
    // // Update role for the specified organization
    // const roleIndex = editedUser.roles.findIndex(
    //   (role) => role.organization.toString() === organizationId
    // );

    // if (roleIndex !== -1) {
    //   editedUser.roles[roleIndex].role = userData.role;
    // } else {
    //   editedUser.roles.push({
    //     organization: organizationId,
    //     role: userData.role,
    //   });
    // }

    await editedUser.save();

    await Log.create({
      user: organizationId,
      message: `User: ${editedUser.name} was updated`,
      type: "User Action",
    });

    res.status(201).json(editedUser);
  } catch (error) {
    return next(new HttpError("Could not Edit User " + error, 500));
  }
};

const GetUsers = async (req, res, next) => {
  const organizationId = req?.query?.organization;
  const userid = req?.userData?.userId;

  let users;
  try {
    const organization = await User.findById(organizationId);

    const organizationRoles = await Role.find({
      organization: organization._id,
    });
    const organizationUsers = organizationRoles.flatMap((role) => role.user);

    //  $or: [{ beat: { $in: assignedBeats } }, { guard: { $in: userGuards } }],

    console.log(organizationUsers);
    users = await User.find({
      _id: { $in: organizationUsers, $ne: organizationId },
    })
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "assignedBeats",
        },
      });

    console.log(users);
    if (!users) {
      return next(new HttpError("Invalid User", 401));
    }

    const usersWithFilteredRoles = users?.map((user) => {
      const filteredRoles = user?.roles.filter(
        (role) => role?.organization?.toString() === organizationId
      );
      return {
        ...user.toObject(),
        roles: filteredRoles,
        role: filteredRoles?.[0],
        isDirectCreator: user?.organization?.toString() === organizationId,
      };
    });

    res.status(201).json(usersWithFilteredRoles);
  } catch (error) {
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

const DeleteGuardsAssigned = async (req, res, next) => {
  const organizationId = req?.query?.organization;
  const userid = req.params.userid;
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

const DeleteUser = async (req, res, next) => {
  const userDataId = req.params.userid;
  const organizationId = req?.params?.organizationid;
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

exports.AddUser = AddUser;
exports.GetUsers = GetUsers;
exports.DeleteGuardsAssigned = DeleteGuardsAssigned;
exports.DeleteUser = DeleteUser;
exports.EditUser = EditUser;
