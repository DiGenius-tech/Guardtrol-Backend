const express = require("express");
const bodyParser = require("body-parser");
const HttpError = require("../models/error-model");
const mailer = require("../Emails/EmailController");
//models
const ClockLogModel = require("../models/ClockLog-Model");

const Role = require("../models/roleModel");
const User = require("../models/user-model");
const Beat = require("../models/BeatModel");
const Guard = require("../models/GuardModel");
const BeatModel = require("../models/BeatModel");
const GuardModel = require("../models/GuardModel");
const path = require("path");
const fs = require("fs");
const Log = require("../models/log-model");
const { ObjectId } = require("mongodb");
const { send } = require("process");
const Modification = require("../models/modificationModel");
const { sendNotificationMail } = require("../Emails/mail-service");
const { setBeatHasUpdate } = require("./mobileController");
const Patrol = require("../models/patrolModel");
const { formatDate, formatTime } = require("../Utils/dateUtils");
const uploadsDir = path.join(__dirname, "..", "uploads", "guards", "profiles");

const app = express();
app.use(bodyParser.json());

// const updateAndLogModification = async (
//   guardId,
//   userId,
//   updateData,
//   type,
//   fileUrl,
//   res,
//   next
// ) => {
//   const userData = await User.findById(userId);

//   const originalGuard = await Guard.findById(guardId);
//   if (!originalGuard) {
//     return next(new HttpError("Guard Not Found", 404));
//   }
//   const userRoleData = await Role.findOne({
//     user: userId,
//     organization: originalGuard.user,
//   });

//   const isSupervisor = userRoleData?.name === "Supervisor";

//   let updatedGuard;
//   try {
//     updatedGuard = await Guard.findByIdAndUpdate(guardId, updateData, {
//       new: true,
//       useFindAndModify: false,
//     });

//     await Log.create({
//       user: originalGuard.user,
//       guard: guardId,
//       message: `Guard: ${updatedGuard.name} was updated `,
//       type: "Guard Action",
//     });

//     if (isSupervisor) {
//       console.log("first");

//       await Modification.create({
//         type,
//         guard: guardId,
//         previousState: originalGuard,
//         newState: updatedGuard,
//         status: "pending",
//         performer: userData._id,
//         organization: originalGuard.user,
//       });
//     }

//     res.status(201).json({ status: true });
//   } catch (err) {
//     return next(
//       new HttpError(`Could Not Update ${type} Information: ${err}`, 401)
//     );
//   }
// };

const updateAndLogModification = async (
  guardId,
  userId,
  updateData,
  type,
  fileUrl,
  res,
  next
) => {
  const userData = await User.findById(userId);
  const originalGuard = await Guard.findById(guardId);

  if (!originalGuard) {
    return next(new HttpError("Guard Not Found", 404));
  }

  const userRoleData = await Role.findOne({
    user: userId,
    organization: originalGuard.user,
  });

  const isSupervisor = userRoleData?.name === "Supervisor";

  const beat = await Beat.findOne({ guards: { $in: [guardId] } });
  if (beat) {
    await setBeatHasUpdate(beat?._id, true);
  }

  let updatedGuard;
  try {
    updatedGuard = await Guard.findByIdAndUpdate(guardId, updateData, {
      new: true,
      useFindAndModify: false,
    });

    await Log.create({
      user: originalGuard.user,
      guard: guardId,
      message: `Guard: ${
        updatedGuard.name
      } was updated on ${new Date().toLocaleString()}`,
      type: "Guard Action",
    });

    if (isSupervisor) {
      const modification = await Modification.create({
        type,
        guard: guardId,
        previousState: originalGuard,
        newState: updatedGuard,
        status: "pending",
        performer: userData._id,
        organization: originalGuard.user,
        beat: beat._id, // Add beat ID to modification
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000), // 48 hours from now
      });

      // Send notifications to owner, manager, and supervisor
      const accountOwner = await User.findById(originalGuard.user);
      const managers = await Role.find({
        organization: originalGuard.user,
        name: "Manager",
      }).populate("user");
      const supervisor = await User.findById(userId);

      const emails = [accountOwner.email];

      if (managers) {
        managers.forEach((role) => {
          emails.push(role.user.email);
        });
      }
      if (supervisor) {
        emails.push(supervisor.email);
      }

      for (const email of emails) {
        await sendNotificationMail({
          email,
          name: "User",
          header: `Guard modification request for ${updatedGuard.name}`,
          subject: `Guard modification request for ${updatedGuard.name}`,
          message1: `A Guard modification request for ${updatedGuard.name} has been initiated.`,
          message2: `Assigned Beat: ${beat?.name || "N/A"}.`,
          message3: `Please review the modification request.`,
          title: `Guard Modification Request`,
        });
      }
    }

    res.status(201).json({ status: true });
  } catch (err) {
    return res.send(
      new HttpError(`Could Not Update ${type} Information: ${err}`, 401)
    );
  }
};

const AddGuards = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const organizationId = req?.params?.organizationId;
  const userData = await User.findById(userid);
  const organizationData = await User.findById(organizationId);

  const { guards } = req.body;

  try {
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!userData) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }

  try {
    const createdGuards = await Promise.all(
      guards.map(async (guard) => {
        const newGuard = new Guard({
          name: guard.full_name,
          phone: guard.phone,
          user: organizationData._id,
        });

        Log.create({
          guard: newGuard._id,
          user: organizationData.organization,
          message: `A new guard: ${newGuard.name?.trim()} was created by ${
            userData?.name
          }`,
          type: "Guard Action",
        });

        const savedGuard = await newGuard.save();
        organizationData.guards = [...organizationData.guards, savedGuard._id];
        return savedGuard;
      })
    );

    await organizationData.save();
    await sendNotificationMail({
      email: organizationData.email,
      name: organizationData.name,
      header: `${guards.length} New Guard${
        guards.length > 1 ? "s" : ""
      } (${guards.map((g) => g.full_name).join(", ")}) ${
        guards.length > 1 ? "have" : "has"
      } been added to your company instance.`,
      subject: `${guards.length} New Guard${
        guards.length > 1 ? "s" : ""
      } (${guards.map((g) => g.full_name).join(", ")}) ${
        guards.length > 1 ? "have" : "has"
      } been added to your company instance.`,
      message1: `${guards.length} New Guard${
        guards.length > 1 ? "s" : ""
      } (${guards.map((g) => g.full_name).join(", ")}) ${
        guards.length > 1 ? "have" : "has"
      } been added to your company instance.`,
      message2:
        "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
      title: `${guards.length} New Guard${guards.length > 1 ? "s" : ""} ${
        guards.length > 1 ? "have" : "has"
      } been added`,
    });

    res.status(201).json(createdGuards);
  } catch (error) {
    const err = new HttpError("Could Not Create Guards " + error, 500);
    return next(err);
  }
};

const AddGuard = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { guard } = req.body;
  const organizationId = req?.params?.organizationId;
  const organizationData = await User.findById(organizationId);

  try {
    if (!organizationData) {
      const error = new HttpError("Invalid Organization", 401);
      return next(error);
    }
    const newGuard = new Guard({
      name: guard.full_name,
      phone: guard.phone,
      user: organizationData._id,
    });

    console.log(newGuard);

    const savedGuard = await newGuard.save();
    organizationData.guards = [...organizationData.guards, savedGuard._id];

    const userRole = await Role.findOne({
      user: userid,
      organization: organizationId,
    });

    Log.create({
      guard: newGuard._id,
      user: organizationData._id,
      message: `A new guard: ${newGuard.name} was created by ${userData.name}`,
      type: "Guard Action",
    });

    await organizationData.save();
    await sendNotificationMail({
      email: organizationData.email,
      name: organizationData.name,
      header: `A Guard (${newGuard?.name?.trim()}) has been added to your company instance.`,
      subject: `A Guard (${newGuard?.name?.trim()}) has been added to your company instance.`,
      message1: `1 New Guard (${newGuard.name?.trim()}) has been added to your company instance.`,
      message2:
        "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
      title: `A Guard (${newGuard?.name?.trim()}) has been added to your company instance.`,
    });
    res.status(201).json(savedGuard);
  } catch (error) {
    const err = new HttpError("Could Not Create Guards " + error, 500);
    return next(err);
  }
};

const AssignBeat = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { beat, guards } = req.body;
  let user;
  try {
    user = await User.findById(userData.organization);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!user) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }
  let thisBeat;
  try {
    thisBeat = await BeatModel.findById(beat._id);
  } catch (error) {
    const err = new HttpError("Could Not Connect to Beat" + error, 401);
    return next(err);
  }
  if (!thisBeat) {
    const error = new HttpError("Beat Not Found", 401);
    return next(error);
  }
  try {
    guards.map(async (guard) => {
      thisBeat.guards = [...thisBeat.guards, guard._id];
    });

    await thisBeat.save();
    await setBeatHasUpdate(thisBeat._id, true);

    await Promise.all(
      guards.map(async (guard) => {
        const g = await GuardModel.findById(guard._id);
        g.isactive = true;
        g.save();

        await Log.create({
          user: userData.organization,
          guard: guard._id,
          beat: beat._id,
          message: `Guards were assigned to beat: ${thisBeat.name} `,
          type: "Guard Action",
        });
      })
    );
    const managers = await Role.find({
      organization: userData.organization,
      name: "Manager",
    }).populate("user");

    const emails = [user];

    if (managers) {
      managers.forEach((role) => {
        emails.push(role?.user);
      });
    }

    const clients = await Role.find({
      organization: userData.organization,
      name: "Client",
      assignedBeats: { $in: beat._id },
    }).populate("user");

    if (clients) {
      clients.forEach((role) => {
        emails.push(role?.user);
      });
    }

    for (const us of emails) {
      await sendNotificationMail({
        email: us.email,
        name: us.name,
        header: `${guards.length} New Guard${
          guards.length > 1 ? "s" : ""
        } (${guards.map((g) => g.name).join(", ")}) ${
          guards.length > 1 ? "have" : "has"
        } been assigned to Beat (${beat.name}).`,
        subject: `${guards.length} New Guard${
          guards.length > 1 ? "s" : ""
        } (${guards.map((g) => g.name).join(", ")}) ${
          guards.length > 1 ? "have" : "has"
        } been assigned to Beat (${beat.name}).`,
        message1: `${guards.length} New Guard${
          guards.length > 1 ? "s" : ""
        } (${guards.map((g) => g.name).join(", ")}) ${
          guards.length > 1 ? "were" : "was"
        } assigned to (${beat.name}).`,
        message2:
          "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
        title: `${guards.length} New Guard${
          guards.length > 1 ? "s" : ""
        } (${guards.map((g) => g.name).join(", ")}) ${
          guards.length > 1 ? "have" : "has"
        } been assigned to Beat (${beat.name})`,
      });
    }

    res.status(201).json(thisBeat);
  } catch (error) {
    console.log(error);
    const err = new HttpError("Could Not Assign Guards to Beat" + error, 500);
    return next(err);
  }
};

const UnAssignGuard = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);

  const { beat, guard, removeFromPatrols } = req.body;
  let user;
  try {
    user = await User.findById(userData.organization);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!user) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }
  // const beat = await Beat.findOne({ guards: { $in: [guardId] } });
  let thisBeat;
  try {
    thisBeat = await BeatModel.findById(beat._id);
  } catch (error) {
    const err = new HttpError("Could Not Connect to Beat" + error, 401);
    return next(err);
  }
  if (!thisBeat) {
    const error = new HttpError("Beat Not Found", 401);
    return next(error);
  }

  try {
    thisBeat = await BeatModel.findByIdAndUpdate(
      beat._id,
      { $pull: { guards: new ObjectId(guard._id) } },
      { new: true }
    );

    if (removeFromPatrols) {
      await Patrol.updateMany(
        { guards: guard._id },
        { $pull: { guards: guard._id } }
      );
    }

    await Log.create({
      user: userData.organization,
      guard: guard._id,
      beat: thisBeat._id,
      message: `Guard has been unassigned from beat: ${thisBeat.name} `,
      type: "Guard Action",
    });

    await thisBeat.save();
    await setBeatHasUpdate(thisBeat._id, true);
    const managers = await Role.find({
      organization: userData.organization,
      name: "Manager",
    }).populate("user");

    const emails = [user];

    if (managers) {
      managers.forEach((role) => {
        emails.push(role?.user);
      });
    }

    const clients = await Role.find({
      organization: userData.organization,
      name: "Client",
      assignedBeats: { $in: beat._id },
    }).populate("user");

    if (clients) {
      clients.forEach((role) => {
        emails.push(role?.user);
      });
    }

    for (const us of emails) {
      await sendNotificationMail({
        email: us.email,
        name: us.name,
        header: `A Guard was Un-assigned from ${beat.name} Beat`,
        subject: `A Guard Un-assigned from Beat!`,
        message1: `A Guard was Un-assigned from ${beat.name}`,
        message2:
          "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
        title: `A New Guard Have Been Added`,
      });
    }

    res.status(201).json(thisBeat);
  } catch (error) {
    console.log(error);
    const err = new HttpError("Could Not Assign Guards to Beat" + error, 500);
    return next(err);
  }
};

const GetGuards = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const organizationId = req?.params?.organizationId;
  const { searchQuery } = req.query;

  let matchConditions = { user: organizationId };

  let userData;
  try {
    userData = await User.findById(userid).populate("roles");
  } catch (error) {
    return next(new HttpError("Could Not Fetch User Data " + error, 500));
  }

  if (!userData) {
    return next(new HttpError("User Not Found", 404));
  }

  if (searchQuery) {
    const searchRegex = new RegExp(searchQuery, "i"); // 'i' for case-insensitive
    matchConditions.$or = [{ phone: searchRegex }, { name: searchRegex }];
  }

  try {
    let userGuards = [];
    const userRole = await Role.findOne({
      user: userid,
      organization: organizationId,
    });

    if (userRole?.name === "Supervisor" || userRole?.name === "Client") {
      const assignedBeats = userRole.assignedBeats;

      const beats = await Beat.find({
        _id: { $in: assignedBeats },
        user: organizationId,
      }).populate({
        path: "guards",
        match: matchConditions,
      });
      userGuards = beats.flatMap((beat) => beat.guards).filter(Boolean);
      res.status(200).json(userGuards);
    } else {
      userGuards = await GuardModel.find(matchConditions);
      res.status(200).json(userGuards);
    }
  } catch (error) {
    return next(new HttpError("Error Fetching Guards " + error, 500));
  }
};

const GetGuardByID = async (req, res, next) => {
  const guardid = req.params.guardid;
  let guard;
  try {
    guard = await GuardModel.findById(guardid);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!guard) {
    const error = new HttpError("No Guard Found", 401);
    return next(error);
  }
  try {
    res.status(200).json(guard);
  } catch (error) {
    const err = new HttpError("Error Fetching Guard " + error, 401);
    return next(error);
  }
};

const DeleteGuard = async (req, res, next) => {
  const guardId = req.params.guardId;
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  try {
    const guard = await Guard.findById(guardId);
    if (!guard) {
      const error = new HttpError("Guard Not Found ", 401);
      return next(error);
    }

    await User.updateMany({ guards: guardId }, { $pull: { guards: guardId } });

    await Beat.updateMany(
      { guards: guardId },
      { $pull: { guards: guardId }, hasupdate: true }
    );

    await Patrol.updateMany(
      { guards: guardId },
      { $pull: { guards: guardId } }
    );

    // Step 4: Delete the guard document itself
    await Guard.deleteOne({ _id: guardId });

    await Log.create({
      user: userData.organization,
      guard: guard._id,
      message: `Guard: ${guard.name} was deleted `,
      type: "Guard Action",
    });

    await sendNotificationMail({
      email: userData.email,
      name: "User",
      header: `A Guard (${guard.name}) has been deleted from your company instance`,
      subject: `A Guard (${guard.name}) has been deleted from your company instance`,
      message1: `A Guard (${guard.name}) has been deleted from your company instance`,
      title: `A Guard (${guard.name}) has been deleted from your company instance`,
    });
    res
      .status(201)
      .json({ mesage: "Guard Deleted Successfully", status: true });
  } catch (err) {
    const error = new HttpError("Error Deleting Guard " + err, 401);
    return next(error);
  }
};

const Update__GUARD__IMAGE__PUT = async (req, res) => {
  try {
    const userid = req?.userData?.userId;
    const userData = await User.findById(userid);
    const { guardId } = req.body;
    const guardData = await Guard.findById(guardId);

    if (!req.file) {
      return res
        .status(400)
        .json({ status: "error", error: "No file uploaded" });
    }
    console.log("req.file.filename", req.file.filename);

    if (
      guardData.profileImage &&
      guardData.profileImage !== "uploads/guards/profiles/guard.png"
    ) {
      const oldImagePath = path.join(guardData.profileImage);
      console.log(uploadsDir);
    }

    const fileUrl = `uploads/guards/profiles/${req.file.filename}`;
    guardData.profileImage = fileUrl;
    await guardData.save();
    console.log(guardData);

    await Log.create({
      user: userData.organization,
      guard: guardData._id,
      message: `Guard: ${guardData.name} was updated `,
      type: "Guard Action",
    });
    return res.json(guardData);
  } catch (error) {
    console.error("Error updating user image:", error);
    return res
      .status(500)
      .json({ status: "error", error: "Internal server error" });
  }
};

const Verify = async (req, res, next) => {
  const guardid = req.params.guardid;
  const { status } = req.body;
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);

  const updated = await Guard.findByIdAndUpdate(guardid, { isactive: status });

  if (!status) {
    await Patrol.updateMany(
      { guards: guardid },
      { $pull: { guards: guardid } }
    );
    await BeatModel.updateMany(
      { guards: guardid },
      { $pull: { guards: guardid } }
    );
  }

  await Log.create({
    user: userData.organization,
    guard: guardid,
    message: `Guard: ${updated.name} was activated`,
    type: "Guard Action",
  });

  res.send({ status: "success" });
};

const AddComment = async (req, res, next) => {
  const guardid = req.params.guardid;
  const { comment, updatedat } = req.body;
  // let guard
  // try {
  //     guard = await GuardModel.findById(guardid)

  // } catch (error) {
  //     const err = new HttpError("Could Not Connect "+error, 401)
  //     return next(err)
  // }
  // if (!guard) {
  //     const error = new HttpError('No Guard Found', 401)
  //     return next(error)
  // }
  Guard.findByIdAndUpdate(
    guardid,
    {
      $push: {
        remarks: {
          comment,
          updatedat,
        },
      },
    },
    { new: true, useFindAndModify: false }
  )
    .then((updatedGuard) => {
      res.status(201).json({ status: true });
    })
    .catch((err) => {
      const error = new HttpError("Could Not Add Comment" + err, 401);
      return next(error);
    });
};

const UpdateProfileImage = async (req, res, next) => {
  const guardId = req.params.guardId;
  const userId = req?.userData?.userId;

  const fileUrl = `uploads/guards/profiles/${req.file.filename}`;

  if (!req.file) {
    return res.status(400).json({ status: "error", error: "No file uploaded" });
  }
  const updateData = { profileImage: fileUrl };

  await updateAndLogModification(
    guardId,
    userId,
    updateData,
    "Guard Update",
    "",
    res,
    next
  );
};

const UpdatePersonalInformation = async (req, res, next) => {
  const guardId = req.params.guardid;
  const userId = req?.userData?.userId;
  const updateData = { ...req.body };

  await updateAndLogModification(
    guardId,
    userId,
    updateData,
    "Guard Update",
    "",
    res,
    next
  );
};

const UpdateIdentification = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ status: "error", error: "No file uploaded" });
  }

  const fileUrl = `uploads/guards/guard-identifications/${req.file.filename}`;
  const updateData = {
    identification: { ...req.body, identificationsFile: fileUrl },
  };
  await updateAndLogModification(
    req.params.guardid,
    req.userData.userId,
    updateData,
    "Guard Identification Update",
    fileUrl,
    res,
    next
  );
};

const UpdateNextOfKin = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ status: "error", error: "No file uploaded" });
  }

  const fileUrl = `uploads/guards/next-of-kin-identifications/${req.file.filename}`;
  const updateData = {
    nextofkin: { ...req.body, nextofkinIdentificationFile: fileUrl },
  };
  await updateAndLogModification(
    req.params.guardid,
    req.userData.userId,
    updateData,
    "Guard Next Of Kin Update",
    fileUrl,
    res,
    next
  );
};

const UpdateBanking = async (req, res, next) => {
  const updateData = { banking: req.body };
  await updateAndLogModification(
    req.params.guardid,
    req.userData.userId,
    updateData,
    "Guard Banking Update",
    null,
    res,
    next
  );
};

const UpdateGuarantor = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ status: "error", error: "No file uploaded" });
  }

  const fileUrl = `uploads/guards/guarantor-identifications/${req.file.filename}`;
  const updateData = {
    guarantor: { ...req.body, identificationFile: fileUrl },
  };
  await updateAndLogModification(
    req.params.guardid,
    req.userData.userId,
    updateData,
    "Guard Guarantor Update",
    fileUrl,
    res,
    next
  );
};

const ClockOut = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const organizationId = req?.params?.organizationId;

  const userData = await User.findById(userid);
  const { guard, beat } = req.body;
  try {
    console.log(req.body);

    const clockInstance = new ClockLogModel({
      user: organizationId,
      guard,
      type: "clock out",
      beat,
    });

    const guardData = await Guard.findById(guard);
    if (!guardData) {
      return next(new HttpError("Guard Not Found ", 404));
    }

    const beatData = await Beat.findById(beat);
    if (beatData) {
      const now = new Date();
      beatData.save();
    }

    if (!beatData) {
      return next(new HttpError("Beat Not Found ", 404));
    }

    guardData.status = "off duty";
    guardData.save();

    console.log(guardData);
    await setBeatHasUpdate(beatData._id, true);
    await clockInstance.save();

    await Log.create({
      user: userData.organization,
      performedBy: userid,
      beat: beatData._id,
      guard,
      message: `${guardData.name} clocked out of Beat ${beatData.name}" on ${
        clockInstance.createdAt && formatDate(clockInstance.createdAt)
      } at ${clockInstance.createdAt && formatTime(clockInstance.createdAt)}`,
      type: "Clock Action",
    });

    res.status(200).json(clockInstance);
  } catch (error) {
    console.log(error);
    console.error("Error creating clock log:", error);
    throw error;
  }
};

exports.AddGuards = AddGuards;
exports.UpdateProfileImage = UpdateProfileImage;
exports.ClockOut = ClockOut;
exports.AddGuard = AddGuard;
exports.AssignBeat = AssignBeat;
exports.UnAssignGuard = UnAssignGuard;
exports.GetGuards = GetGuards;
exports.DeleteGuard = DeleteGuard;
exports.GetGuardByID = GetGuardByID;
exports.Update__GUARD__IMAGE__PUT = Update__GUARD__IMAGE__PUT;
exports.Verify = Verify;
exports.AddComment = AddComment;
exports.UpdatePersonalInformation = UpdatePersonalInformation;
exports.UpdateIdentification = UpdateIdentification;
exports.UpdateNextOfKin = UpdateNextOfKin;
exports.UpdateBanking = UpdateBanking;
exports.UpdateGuarantor = UpdateGuarantor;
