const express = require("express");
const bodyParser = require("body-parser");
const User = require("../models/user-model");
const Beat = require("../models/BeatModel");
const HttpError = require("../models/error-model");
const mailer = require("../Emails/EmailController");
const GuardModel = require("../models/GuardModel");
const { model } = require("mongoose");
const BeatModel = require("../models/BeatModel");
const Log = require("../models/log-model");
const Role = require("../models/roleModel");
const { sendNotificationMail } = require("../Emails/mail-service");
const Modification = require("../models/modificationModel");
const { setBeatHasUpdate } = require("./mobileController");

const app = express();
app.use(bodyParser.json());

const AddBeats = async (req, res, next) => {
  const beats = req.body;
  const userid = req?.userData?.userId;
  let userData;
  let organizationData;

  try {
    userData = await User.findById(userid);

    const organizationId = req.params.organizationId;
    organizationData = await User.findById(organizationId);
  } catch (error) {
    const err = new HttpError("Error " + error, 401);
    return next(err);
  }

  if (!userData) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }
  if (!organizationData) {
    const error = new HttpError("Invalid Organization", 401);
    return next(error);
  }

  try {
    const createdBeats = await Promise.all(
      beats.map(async (beat) => {
        const newBeat = new Beat({
          name: beat.beat_name,
          address: beat.address,
          description: beat.description,
          user: organizationData._id,
        });

        const savedBeat = await newBeat.save();
        await Log.create({
          user: organizationData._id,
          beat: savedBeat._id,
          message: `Beat: ${savedBeat.name} was created by ${userData?.name}`,
          type: "Beat Action",
        });
        organizationData.beats = [...organizationData.beats, savedBeat._id];
        return savedBeat;
      })
    );

    await organizationData.save();
    await sendNotificationMail({
      email: organizationData.email,
      name: organizationData.name,
      header: `${beats.length} New Beat${beats.length > 1 ? "s" : ""} (${beats
        .map((b) => b.beat_name)
        .join(", ")}) ${
        beats.length > 1 ? "have" : "has"
      } been added to your company instance.`,
      subject: `${beats.length} New Beat${beats.length > 1 ? "s" : ""} (${beats
        .map((b) => b.beat_name)
        .join(", ")}) ${
        beats.length > 1 ? "have" : "has"
      } been added to your company instance.`,
      message1: `${beats.length} New Beat${beats.length > 1 ? "s" : ""} (${beats
        .map((b) => b.beat_name)
        .join(", ")}) ${
        beats.length > 1 ? "have" : "has"
      } been added to your company instance.`,
      message2:
        "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
      title: `${beats.length} New Beat${beats.length > 1 ? "s" : ""} (${beats
        .map((b) => b.beat_name)
        .join(", ")}) ${
        beats.length > 1 ? "have" : "has"
      } been added to your company instance.`,
    });

    res.status(201).json(createdBeats);
  } catch (error) {
    const err = new HttpError("Could not create beats " + error, 500);
    return next(err);
  }
};

const AddBeat = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const beat = req.body;

  let userData;
  let organizationData;
  try {
    userData = await User.findById(userid);
    const organizationId = req.params.organizationId;
    organizationData = await User.findById(organizationId);
  } catch (error) {
    const err = new HttpError("Invalid organization" + error, 401);
    return next(err);
  }
  if (!userData) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }

  try {
    const newBeat = new Beat({
      name: beat.name,
      address: beat.address,
      description: beat.description,
      user: organizationData._id,
    });

    const savedBeat = await newBeat.save();
    organizationData.beats = [...organizationData.beats, savedBeat._id];

    await organizationData.save();
    await Log.create({
      user: organizationData._id,
      beat: savedBeat._id,
      message: `Beat: ${newBeat.name} was created`,
      type: "Beat Action",
    });

    await sendNotificationMail({
      email: organizationData.email,
      name: organizationData.name,
      header: `Beat (${savedBeat.name?.trim()}) has been added to your company instance.`,
      subject: `Beat (${savedBeat.name?.trim()}) has been added to your company instance.`,
      message1: `Beat (${savedBeat.name?.trim()}) has been added to your company instance.`,
      message2:
        "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
      title: `Beat (${savedBeat.name?.trim()}) has been added to your company instance`,
    });

    res.status(201).json({ status: true });
  } catch (error) {
    const err = new HttpError("Could not create beat " + error, 500);
    return next(err);
  }
};

const EditBeat = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const beat = req.body;
  const userData = await User.findById(userid);
  const organizationId = req.params.organizationId;
  let editedBeat;
  let organizationData;
console.log("Editing Beat", beat);
  try {
    organizationData = await User.findById(organizationId);
    editedBeat = await Beat.findById(beat._id);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }

  if (!editedBeat) {
    const error = new HttpError("Beat Not Found", 401);
    return next(error);
  }

  if (!organizationData) {
    const error = new HttpError("Organization Not Found", 401);
    return next(error);
  }

  const userRoleData = await Role.findOne({
    user: userid,
    organization: organizationId,
  });

  const isSupervisor = userRoleData?.name === "Supervisor";

  try {
    const originalBeat = { ...editedBeat._doc };

    editedBeat.name = beat.name;
    editedBeat.isactive = beat.isactive;
    editedBeat.address = beat.address;
    editedBeat.description = beat.description;
    editedBeat.bypassRequest = beat.bypassRequest;
    editedBeat.beatTrigger = originalBeat.beatTrigger;

    await editedBeat.save();
    await setBeatHasUpdate(editedBeat._id);
    await Log.create({
      user: organizationData._id,
      beat: editedBeat._id,
      message: `Beat: ${editedBeat.name} was updated by ${userData?.name}`,
      type: "Beat Action",
    });

    const accountOwner = await User.findById(editedBeat.user);
    const managers = await Role.find({
      organization: editedBeat.user,
      name: "Manager",
    }).populate("user");

    const emails = [accountOwner];

    if (managers) {
      managers.forEach((role) => {
        emails.push(role?.user);
      });
    }

    if (isSupervisor) {
      const supervisor = await User.findById(userid);
      emails.push(supervisor);
      await Modification.create({
        type: "Beat Update",
        beat: editedBeat._id,
        previousState: originalBeat,
        newState: editedBeat,
        status: "pending",
        performer: userData._id,
        organization: organizationData._id,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      });

      for (const us of emails) {
        await sendNotificationMail({
          email: us?.email,
          name: organizationData?.name,
          header: `Beat modification request for ${editedBeat.name}`,
          subject: `Beat modification request for ${editedBeat.name}`,
          message1: `A Beat modification request for ${editedBeat.name} has been initiated.`,
          message2: `Assigned Beat: ${beat?.name || "N/A"}.`,
          message3: `Please review the modification request.`,
          title: `Beat modification request`,
        });
      }
    }

    const clients = await Role.find({
      organization: editedBeat.user,
      name: "Client",
      assignedBeats: { $in: editedBeat._id },
    }).populate("user");

    if (clients) {
      clients.forEach((role) => {
        emails.push(role?.user);
      });
    }

    for (const us of emails) {
      await sendNotificationMail({
        email: us?.email,
        name: organizationData.name,
        header: `Beat: ${editedBeat.name} was updated by ${userData?.name}`,
        subject: `Beat Update`,
        message1: `Beat: ${editedBeat.name} was updated.`,
        message2:
          "If you encounter any inconvenience, don't hesitate to reach out to our support team.",
        title: `Beat Update`,
      });
    }

    res.status(201).json({ status: true });

    // Notify manager, owner, and supervisor
  } catch (error) {
    console.log(error);
    const err = new HttpError("Could not Edit Beat " + error, 500);
    return next(err);
  }
};

const GetBeats = async (req, res, next) => {
  const userId = req?.userData?.userId;
  const organizationId = req?.params?.organizationId;
  const page = parseInt(req.query.page) || null;
  const limit = parseInt(req.query.limit) || null;
  const { searchQuery } = req.query;

  let matchConditions = { user: organizationId };

  try {
    const userData = await User.findById(userId).populate("roles");
    if (!userData) {
      return next(new HttpError("User Not Found", 404));
    }

    const userRole = await Role.findOne({
      user: userId,
      organization: organizationId,
    });

    if (!userRole) {
      return next(new HttpError("Invalid organization for user", 404));
    }

    if (searchQuery) {
      const searchRegex = new RegExp(searchQuery, "i"); // 'i' for case-insensitive
      matchConditions.$or = [{ name: searchRegex }];
    }

    let beats = [];
    let totalBeats = 0;

    if (
      userRole &&
      (userRole.name === "Supervisor" || userRole.name === "Client")
    ) {
      const assignedBeats = userRole.assignedBeats;

      if (page && limit) {
        beats = await Beat.find({
          _id: { $in: assignedBeats },
          ...matchConditions,
        })
          .populate("guards")
          .skip((page - 1) * limit)
          .limit(limit);

        totalBeats = await Beat.countDocuments({
          _id: { $in: assignedBeats },
        });
      } else {
        beats = await Beat.find({
          _id: { $in: assignedBeats },
          ...matchConditions,
        }).populate("guards");

        totalBeats = beats.length;
      }
    } else {
      const organizationUser = await User.findById(organizationId)
        .populate("beats")
        .populate({
          path: "beats",
          populate: {
            path: "guards",
          },
        });

      if (organizationUser) {
        if (page && limit) {
          beats = await Beat.find({
            user: organizationUser._id,
            ...matchConditions,
          })
            .populate("guards")
            .skip((page - 1) * limit)
            .limit(limit);
        } else {
          beats = await Beat.find({
            user: organizationUser._id,
            ...matchConditions,
          });
        }
        totalBeats = await Beat.countDocuments({
          user: organizationUser._id,
        });
      }
    }

    return res.status(200).json({
      beats,
      currentPage: page || 1,
      totalPages: page && limit ? Math.ceil(totalBeats / limit) : 1,
      totalBeats,
    });
  } catch (error) {
    console.error(error);
    return next(new HttpError("Could Not Fetch Beats " + error, 500));
  }
};

const DeleteGuardsAssigned = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const organization = req.params.organizationId;
  const { beat } = req.body;

  let userData;
  let organizationData;
  try {
    userData = await User.findById(userid);
    organizationData = await User.findById(organization);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!userData) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }
  if (!organizationData) {
    const error = new HttpError("Invalid organization", 401);
    return next(error);
  }
  let thisBeat;
  try {
    thisBeat = await BeatModel.findById(beat._id);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!thisBeat) {
    const error = new HttpError("Beat Not Found", 401);
    return next(error);
  }

  try {
    thisBeat.guards = [];
    await thisBeat.save();
    await setBeatHasUpdate(thisBeat._id);
    await sendNotificationMail({
      email: organizationData.email,
      name: organizationData.name,
      header: `${beat.guards.length} Guard${
        beat.guards.length > 1 ? "s" : ""
      } ${beat.guards.length > 1 ? "were" : "was"} deleted from ${
        beat.name
      } Beat`,
      subject: `${beat.guards.length} Guard${
        beat.guards.length > 1 ? "s" : ""
      } ${beat.guards.length > 1 ? "were" : "was"} deleted from Beat!`,
      message1: `${beat.guards.length} Guard${
        beat.guards.length > 1 ? "s" : ""
      } ${beat.guards.length > 1 ? "were" : "was"} deleted from ${beat.name}`,
      message2:
        "If you did not perform this action, don't hesitate to reach out to our support team.",
      title: `${beat.guards.length} Guard${
        beat.guards.length > 1 ? "s" : ""
      } deleted from Beat`,
    });
    res.status(201).json({
      message: `All Assigned Guards Have Been Deleted From ${beat.name}`,
    });
  } catch (error) {
    const err = new HttpError("Could not Delete beats " + error, 500);
    return next(err);
  }
};

const DeleteBeat = async (req, res, next) => {
  const beatId = req.body.beatId;
  const organization = req.params.organizationId;
  const userid = req?.userData?.userId;
  try {
    const beat = await Beat.findById(beatId);
    const userid = req?.userData?.userId;
    const userData = await User.findById(userid);
    const organizationData = await User.findById(organization);

    if (!beat) {
      const error = new HttpError("Beat Not Found ", 401);
      return next(error);
    }
    if (!organizationData) {
      const error = new HttpError("Organization Not Found ", 401);
      return next(error);
    }

    await User.updateMany({ beats: beatId }, { $pull: { beats: beatId } });

    await Log.create({
      user: organizationData._id,
      beat: beat._id,
      message: `Beat: ${beat.name} was deleted by ${userData?.name}`,
      type: "Beat Action",
    });
    await setBeatHasUpdate(beat._id, true);
    await Beat.deleteOne({ _id: beatId });
    res.status(201).json({ mesage: "Beat Deleted Successfully", status: true });
  } catch (err) {
    const error = new HttpError("Error Deleting Beat " + err, 401);
    return next(error);
  }
};

exports.AddBeats = AddBeats;
exports.AddBeat = AddBeat;
exports.GetBeats = GetBeats;
exports.DeleteGuardsAssigned = DeleteGuardsAssigned;
exports.DeleteBeat = DeleteBeat;
exports.EditBeat = EditBeat;

// const EditBeat = async (req, res, next) => {
//   const userid = req?.userData?.userId;
//   const beat = req.body;
//   const userData = await User.findById(userid);
//   const organizationId = req.params.organizationId;
//   let editedBeat;
//   let organizationData;

//   try {
//     organizationData = await User.findById(organizationId);

//     editedBeat = await Beat.findById(beat._id);
//   } catch (error) {
//     const err = new HttpError("Could Not Connect " + error, 401);
//     return next(err);
//   }
//   if (!editedBeat) {
//     const error = new HttpError("Beat Not Found", 401);
//     return next(error);
//   }
//   if (!organizationData) {
//     const error = new HttpError("Organization Not Found", 401);
//     return next(error);
//   }

//   try {
//     editedBeat.name = beat.name;
//     editedBeat.isactive = beat.isactive;
//     editedBeat.address = beat.address;
//     editedBeat.description = beat.description;

//     await Log.create({
//       user: organizationData._id,
//       beat: editedBeat._id,
//       message: `Beat: ${editedBeat.name} was updated by ${userData?.name}`,
//       type: "Beat Action",
//     });
//     await editedBeat.save();
//     res.status(201).json({ status: true });
//   } catch (error) {
//     const err = new HttpError("Could not Edit Beat " + error, 500);
//     return next(err);
//   }
// };
