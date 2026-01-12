const express = require("express");
const bodyParser = require("body-parser");
const HttpError = require("../models/error-model");
const mailer = require("../Emails/EmailController");
//models
const User = require("../models/user-model");
const Beat = require("../models/BeatModel");
const Guard = require("../models/GuardModel");
const GuardModel = require("../models/GuardModel");
const Point = require("../models/pointModel");
const Patrol = require("../models/patrolModel");
const ClockLogModel = require("../models/ClockLog-Model");
const BreakLogModel = require("../models/BreakLogModel");
const Subscription = require("../models/subscriptionModel");
const Log = require("../models/log-model");
const PatrolInstance = require("../models/patrolInstanceModel");
const Break = require("../models/Break");
const { handleFormatDate } = require("../Utils/Functions");
const {
  formatDateTime,
  formatDate,
  formatTime,
} = require("../Utils/dateUtils");

const app = express();
app.use(bodyParser.json());

const GetGuards = async (req, res, next) => {
  const beatId = req?.params?.beatid;

  let beat;
  try {
    beat = await Beat.findById(beatId).populate({
      path: "guards",
      model: GuardModel,
    });
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!beat) {
    const error = new HttpError("Invalid Beat", 401);
    return next(error);
  }
  beat.isactive = true;
  await beat.save();
  try {
    //const beatGuards = await GuardModel.find({ beat: beatId });
    console.log(beat.guards);
    setBeatHasUpdate(beatId, false);
    res.status(200).json(beat.guards);
  } catch (error) {
    const err = new HttpError("Error Fetching Guards " + error, 401);
    return next(error);
  }
};

/////////////////////////
/////Point Methods///////
/////////////////////////
const GetPoints = async (req, res, next) => {
  const beatId = req?.params?.beatid;

  let points;
  try {
    points = await Point.find({ beat: beatId });
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  try {
    //const beatGuards = await GuardModel.find({ beat: beatId });
    setBeatHasUpdate(beatId, false);
    res.status(200).json(points);
  } catch (error) {
    const err = new HttpError("Error Fetching Points " + error, 401);
    return next(error);
  }
};

const CreatePoint = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);

  const { beatid } = req?.params;

  const { name, coordinates, description, accuracy, enclosed } = req.body;
  try {
    const point = new Point({
      user: userData.organization,
      name,
      description,
      coordinates,
      beat: beatid,
      accuracy,
      enclosed,
    });

    const fileUrl = `uploads/beats/${beatid}/points/${req.file.filename}`;

    if (fileUrl) {
      point.image = fileUrl;
    }

    await point.save();

    await Log.create({
      user: userid,
      beat: beatid,
      message: `point was created`,
      type: "Beat Action",
    });
    // await mailer.sendPointMail({
    //   name: userData.name,
    //   subject: "Guardtrol Point",
    //   email: userData.email,
    //   plan,
    //   date: point.createdAt.toLocaleDateString(),
    //   title: "Point Successful",
    //   beats: point.maxbeats,
    //   amount: `₦${formatNumberWithCommas(totalamount)}`,
    // });

    res.status(201).json(point);
  } catch (error) {
    console.log(error);
    console.error("Error creating point:", error);
    throw error;
  }
};

const DeletePoint = async (req, res, next) => {
  try {
    const userid = req?.userData?.userId;
    const { pointId } = req.params;

    const point = await Point.findByIdAndDelete(pointId);

    if (!point) {
      return res
        .status(404)
        .json({ status: false, message: "Point not found" });
    }

    await Patrol.updateMany(
      { points: pointId },
      { $pull: { points: pointId } }
    );

    await Log.create({
      user: userid,
      beat: point.beat,
      message: `point was deleted`, //${savedBeat.name}, no saved beat here
      type: "Beat Action",
    });
    res.status(200).json({ status: true });
  } catch (error) {
    console.error("Error deleting point:", error);
    throw error;
  }
};

const UpdatePoint = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);

  const { pointId } = req?.params;
  const { name, description, coordinates } = req.body;
  try {
    await Point.findByIdAndUpdate(pointId, {
      name,
      description,
      coordinates,
    });

    await Log.create({
      user: userid,
      message: `point was created`,
      type: "Beat Action",
    });

    const point = await Point.findById(pointId);

    res.status(200).json(point);
  } catch (error) {
    console.error("Error creating point:", error);
    throw error;
  }
};

///////////////////////////
///// Patrol Methods //////
///////////////////////////

const GetPatrols = async (req, res, next) => {
  const beatId = req?.params?.beatid;

  let patrols;
  try {
    patrols = await Patrol.find({ beat: beatId })
      .populate("points")
      .populate("guards");
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  try {
    setBeatHasUpdate(beatId, false);
    res.status(200).json(patrols);
  } catch (error) {
    const err = new HttpError("Error Fetching Patrols " + error, 401);
    return next(error);
  }
};

const CreatePatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);

  const beatid = req?.params?.beatId;

  const {
    name,
    points,
    frequency,
    startTime,
    description,
    guards,
    timetocompletepatrol,
  } = req.body;
  try {
    const patrol = new Patrol({
      user: userData.organization,
      name,
      time: startTime,
      points,
      guards,
      frequency,
      description,
      beat: beatid,
      timetocompletepatrol,
    });

    const beatData = await Beat.findById(beatid);

    Log.create({
      user: userData.organization,
      beat: beatid,
      message: `A new patrol: ${patrol?.name} was created for beat:${beatData?.name} `,
      type: "Patrol Action",
    });

    await patrol.save();

    res.status(201).json(patrol);
  } catch (error) {
    console.error("Error creating patrol:", error);
    throw error;
  }
};

const UpdatePatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { patrolId } = req?.params;
  const {
    name,
    points,
    guards,
    frequency,
    description,
    startTime,
    timetocompletepatrol,
  } = req.body;
  try {
    await Patrol.findByIdAndUpdate(patrolId, {
      name,
      description,
      frequency,
      guards,
      time: startTime,
      points,
      timetocompletepatrol,
    });

    const patrol = await Patrol.findById(patrolId);
    const beat = await Beat.findById(patrol.beat);
    const now = new Date();
    beat.lastseen = now;
    beat.save();

    res.status(200).json(patrol);
  } catch (error) {
    console.error("Error creating patrol:", error);
    throw error;
  }
};

const DeletePatrol = async (req, res, next) => {
  try {
    const { patrolId } = req?.params;
    await Patrol.findByIdAndDelete(patrolId);
    res.status(200).json({ status: true });
  } catch (error) {
    console.error("Error deleting patrols:", error);
    throw error;
  }
};

const StartPatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const { guard, patrol } = req.body;
  const userData = await User.findById(userid);
  const data = req.body;
  try {
    const existingPatrolInstance = await PatrolInstance.findOne({
      key: data.key,
    });

    const patrolData = await Patrol.findById(data.patrol);

    if (existingPatrolInstance) {
      return next(new HttpError("Patrolinstance already exists", 500));
    }
    const patrolInstance = new PatrolInstance({
      key: data.key,
      user: patrolData.user,
      guard: data.guard,
      patrol: data.patrol,
      starttime: data.starttime,
      beat: data.beat,
      status: data.status,
      description: data.message ? [data.message] : ['Patrol created']
    });

    const beatData = await Beat.findById(data.beat);

    if (beatData) {
      const now = new Date();
      beatData.lastseen = now;
      beatData.save();

      const guardData = await GuardModel.findById(data.guard);

      Log.create({
        user: userData.organization,
        beat: data.beat,
        happendAt: data.starttime,
        message: `Patrol: ${patrolData.name} was started at beat "${beatData.name}" by ${guardData?.name}`,
        type: "Patrol Action",
      });
    }
    await patrolInstance.save();

    res.status(200).json(patrolInstance);
  } catch (error) {
    throw error;
  }
};

const CompletePatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const data = req.body;
  try {
    const userData = await User.findById(userid);
    await PatrolInstance.findOneAndUpdate(
      { key: data.key },
      {
        status: data.status,
        guard: data.guard,
        endtime: data.endtime,
        status: data.status,
        abandonedby: data.abandonedby,
        $push: {
          description: data.message || 'Patrol completed'
        }
      }
    );

    const patrolInstanceData = await PatrolInstance.findOne({ key: data.key });
    const guardData = await GuardModel.findById(data.guard);
    const patrolData = await Patrol.findById(patrolInstanceData?.patrol);

    const beatData = await Beat.findById(patrolData?.beat);
    if (beatData) {
      const now = new Date();
      beatData.lastseen = now;
      beatData.save();
    }

    if (patrolInstanceData && patrolData && beatData && guardData) {
      Log.create({
        user: userData.organization,
        beat: data.beat,
        message: `Patrol: ${patrolData.name} was completed for beat:${beatData.name} by ${guardData.name}`,
        type: "Patrol Action",
        happendAt: data.endtime,
      });
    } else {
      return next(new HttpError("Patrol Not Found ", 500));
    }

    const patrolInstance = await PatrolInstance.find({ key: data.key });
    res.status(200).json(patrolInstance);
  } catch (error) {
    console.error("Error updating patrolInstance:", error);
    throw error;
  }
};


const InterruptPatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const data = req.body;
  try {
    const userData = await User.findById(userid);
    await PatrolInstance.findOneAndUpdate(
      { key: data.key },
      {
        interrupted: true,
        status: data.status,
        guard: data.guard,
        endtime: data.endtime,
        status: data.status,
        abandonedby: data.abandonedby,
        $push: {
          description: data.message || 'Patrol interrupted'
        },
      }
    );

    const patrolInstanceData = await PatrolInstance.findOne({ key: data.key });
    const guardData = await GuardModel.findById(data.guard);
    const patrolData = await Patrol.findById(patrolInstanceData?.patrol);

    const beatData = await Beat.findById(patrolData?.beat);
    if (beatData) {
      const now = new Date();
      beatData.lastseen = now;
      beatData.save();
    }

    if (patrolInstanceData && patrolData && beatData && guardData) {
      Log.create({
        user: userData.organization,
        beat: data.beat,
        message: `Patrol: ${patrolData.name} was ${data.message} at beat:${beatData.name} by ${guardData.name}`,
        type: "Patrol Action",
        happendAt: data.endtime,
      });
    } else {
      return next(new HttpError("Patrol Not Found ", 500));
    }

    const patrolInstance = await PatrolInstance.find({ key: data.key });
    res.status(200).json(patrolInstance);
  } catch (error) {
    console.error("Error updating patrolInstance:", error);
    throw error;
  }
};
const AbandonPatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const data = req.body;
  try {
    const userData = await User.findById(userid);
    await PatrolInstance.findOneAndUpdate(
      { key: data.key },
      {
        status: data.status,
        guard: data.abandonedby,
        abandonedby: data.abandonedby,
        $push: {
          description: data.message || 'Patrol abandoned'
        },
      }
    );

    const patrolInstanceData = await PatrolInstance.findOne({ key: data.key });
    const guardData = await GuardModel.findById(data.abandonedby);
    const patrolData = await Patrol.findById(patrolInstanceData?.patrol);

    const beatData = await Beat.findById(patrolData?.beat);
    if (beatData) {
      const now = new Date();
      beatData.lastseen = now;
      beatData.save();
    }

    if (patrolInstanceData && beatData) {
      Log.create({
        user: userData.organization,
        beat: beatData._id,
        message: `Patrol: ${patrolData.name} was abandoned for beat:${beatData.name} by ${guardData?.name}`,
        type: "Patrol Action",
      });
    } else {
      return next(new HttpError("Patrol Not Found ", 500));
    }

    const patrolInstance = await PatrolInstance.find({ key: data.key });
    res.status(200).json(patrolInstance);
  } catch (error) {
    console.error("Error updating patrolInstance:", error);
    throw error;
  }
};

const DeletePatrolInstance = async (req, res, next) => {
  try {
    const { instancekey } = req?.params;
    await PatrolInstance.findOneAndDelete({ key: instancekey });
    res.status(200).json({ status: true });
  } catch (error) {
    console.error("Error deleting Patrol Instance:", error);
    throw error;
  }
};

const UploadPatrolRecords = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { patrols } = req.body;
  try {
    const newPatrols = await PatrolInstance.insertMany(
      patrols.map((pat) => {
        return { ...pat, user: userData.organization };
      })
    );

    res.status(200).json(newPatrols);
  } catch (error) {
    console.error("Error updating patrolInstances:", error);
    throw error;
  }
};
///////////////////////////
///// ClockLog Methods //////
///////////////////////////

const ClockOut = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const {
    guard,
    time: happendAt,
    messagetype,
    beat,
    clockoutreason,
    clockoutmessage: message,
    bypass,
  } = req.body;
  try {
    const clockInstance = new ClockLogModel({
      user: userData.organization,
      guard,
      clockoutreason,
      type: "clock out",
      beat,
      message,
      happendAt,
    });

    if (req.file) {
      const fileUrl = `uploads/beats/${beat}/clockoutmessage/${req.file.filename}`;

      if (fileUrl) {
        clockInstance.audio = fileUrl;
      }
    }

    const guardData = await Guard.findById(guard);
    if (!guardData) {
      return next(new HttpError("Guard Not Found ", 404));
    }

    const beatData = await Beat.findById(beat);
    if (beatData) {
      const now = new Date();
      beatData.lastseen = now;
      beatData.save();
    }

    if (!beatData) {
      return next(new HttpError("Beat Not Found ", 404));
    }

    guardData.status = "off duty";
    guardData.save();

    console.log(guardData);
    await clockInstance.save();

    const logData = await Log.create({
      user: userData.organization,
      beat: beatData._id,
      clockInstance: clockInstance._id,
      guard,
      message: `${guardData.name} clocked ${
        bypass === "true" || bypass === true
          ? "out (Bypass) at Beat"
          : "out of Beat"
      } "${beatData.name}" ${
        happendAt
          ? `on ${formatDate(happendAt)} at  ${formatTime(happendAt)}`
          : `on ${formatDate(clockInstance.createdAt)} at  ${formatTime(
              clockInstance.createdAt
            )}`
      } 
      `,
      type: "Clock Action",
      happendAt: happendAt || clockInstance.createdAt,
    });

    console.log(logData);
    res.status(200).json(clockInstance);
  } catch (error) {
    console.log(error);
    console.error("Error creating clock log:", error);
    throw error;
  }
};

const ClockIn = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const {
    guard,
    time: happendAt,
    messagetype,
    beat,
    message,
    bypass,
  } = req.body;
  const guardData = await Guard.findById(guard);

    if (!guardData) {
      return next(new HttpError("Guard Not Found ", 404));
    }
  try {
    const clockInstance = new ClockLogModel({
      user: userData.organization,
      guard: guardData._id,
      type: "clock in",
      beat,
      bypass,
      happendAt,
    });

    

    const beatData = await Beat.findById(beat);
    if (beatData) {
      const now = new Date();
      beatData.lastseen = now;
      beatData.save();
    }
    guardData.status = "on duty";
    guardData.save();

    await clockInstance.save();

    if (!beatData) {
      return next(new HttpError("Beat Not Found ", 404));
    }

    Log.create({
      user: userData.organization,
      beat,
      guard,
      clockInstance: clockInstance._id,
      message: `${guardData.name} clocked ${
        bypass ? "in (Bypass) at Beat" : "in at Beat"
      } "${beatData.name}" on ${happendAt && formatDate(happendAt)} at ${
        happendAt && formatTime(happendAt)
      }`,
      type: "Clock Action",
      happendAt,
    });

    res.status(200).json(clockInstance);
  } catch (error) {
    console.error("Error creating clock log:", error);
    throw error;
  }
};

// break

const OffBreak = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { guard, time: happendAt, beat, message } = req.body;
  try {
    const breakInstance = new BreakLogModel({
      user: userid,
      guard,
      happendAt,
      type: "off break",
      beat,
      message,
    });

    const guardData = await Guard.findById(guard);
    guardData.status = "on duty";
    guardData.save();
    const beatData = await Beat.findById(beat);
    await breakInstance.save();

    Log.create({
      user: userid,
      beat: beatData._id,
      guard,
      happendAt,
      message: `${guardData.name} is Back From Break at ${beatData.name} by ${breakInstance.createdAt}`,
      type: "Break Action",
    });

    res.status(200).json(breakInstance);
  } catch (error) {
    console.error("Error creating break log:", error);
    throw error;
  }
};

const TakeBreak = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { guard, time: happendAt, beat, message, duration, breakname, breakid, } = req.body;
  try {
    const breakInstance = new BreakLogModel({
      user: userid,
      guard,
      type: "on break",
      beat,
      duration,
      message:`${message} ${breakname}`,
      break: breakid,
      happendAt,
    });

    const guardData = await Guard.findById(guard);
    if (guardData) {
      guardData.status = "on break";
      await guardData.save();
    }

    const beatData = await Beat.findById(beat);
    if (beatData) {
      const now = new Date();
      beatData.lastseen = now;
      beatData.save();
    }
    await breakInstance.save();

    Log.create({
      user: userid,
      beat,
      happendAt,
      guard,
      message: `${guardData.name} Took ${breakname} Break for  ${duration}mins  at ${beatData.name} by ${breakInstance.createdAt}`,
      type: "Break Action",
    });

    res.status(200).json(breakInstance);
  } catch (error) {
    console.error("Error creating Break log:", error);
    throw error;
  }
};

const CheckForUpdate = async (req, res, next) => {
  const { architecture } = req?.params;

  let url = "https://guardtrol.alphatrol.com/download/guardtrolv2_01.apk";
  switch (architecture) {
    case "arm64-v8a":
      url = "https://guardtrol.alphatrol.com/download/guardtrolv2_01.apk";

      break;
    case "armeabi-v7a":
      url = "https://guardtrol.alphatrol.com/download/guardtrolv2_01.apk";

      break;
    case "x86":
      url = "https://guardtrol.alphatrol.com/download/guardtrolv2_01.apk";

      break;
    case "x86_64":
      url = "https://guardtrol.alphatrol.com/download/guardtrolv2_01.apk";

      break;

    default:
      url = "https://guardtrol.alphatrol.com/download/guardtrolv2_01.apk";
      break;
  }

  res
    .status(200)
    .json({ latest_version: "2.0.1", update_url: url, force: true });
};

const GetBeat = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const beatid = req?.params?.beatId;
  let beat;
  try {
    beat = await Beat.findById(beatid).populate({
      path: "guards",
      model: GuardModel,
    });
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!beat) {
    const error = new HttpError("Invalid Beat", 401);
    return next(error);
  }

  try {
    setBeatHasUpdate(beat?._id, false);
    res.status(200).json(beat);
  } catch (error) {
    const err = new HttpError("Could not get beat " + error, 500);
    return next(err);
  }
};

const getCurrentSubscriptionForUser = async (req, res, next) => {
  const organizationId = req?.params?.organizationId;
  try {
    const subscriptions = await Subscription.find({
      user: organizationId,
    })
      .sort({ expiresat: -1 })
      .limit(1);

    if (subscriptions.length > 0) {
      console.log(subscriptions);
      return res.status(200).json(subscriptions[0]);
    } else {
      return res.status(200).json(null);
    }
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: "An error occurred while fetching the subscription" });
  }
};

const setBeatHasUpdate = async (beatId, status) => {
  let beat;
  try {
    beat = await Beat.findById(beatId);
    beat.hasupdate = status;
    await beat.save();

    return true;
  } catch (error) {
    console.error(error);
  }
};

const getBeatHasUpdate = async (req, res, next) => {
  const beatId = req?.params?.beatId;
  let beat;
  try {
    const now = new Date();
    beat = await Beat.findById(beatId);

    return res.status(200).json(beat?.hasupdate);
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: "An error occurred while getting beat has update" });
  }
};

const getBeatHasBypassRequest = async (req, res, next) => {
  const beatId = req?.params?.beatId;
  let beat;
  let user;
  try {
    beat = await Beat.findById(beatId);
    user = await User.findById(beat.user);

    if (beat.bypassRequest == true) {
      beat.bypassRequest = false;
      await beat.save();

      return res.status(200).json({ value: true, email: user.email });
    }

    return res.status(200).json({ value: false, email: user.email });
  } catch (error) {
    console.log(beatId);
    console.log(beat);
    console.error(error);
    return res.status(500).json({
      error: `An error occurred while getting bypass request ${error} ${user} ${beat}`,
    });
  }
};

const deActivateBeat = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const beatId = req?.params?.beatId;
  let beat;
  try {
    beat = await Beat.findById(beatId);
    beat.isactive = false;
    await beat.save();
    await Log.create({
      user: userid,
      beat: beat?._id,
      message: `${beat?.name} was deactivated`,
      type: "Beat Action",
    });

    setBeatHasUpdate(beat?._id, false);
    return res.status(200).json(beat);
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: "An error occurred while deactivating beat" });
  }
};
/////Breaks/////
///////////////////////////
///// Break Methods ///////
///////////////////////////



const GetBreaks = async (req, res, next) => {
  const beatId = req?.params?.beatid;

  let breaks;
  try {
    breaks = await Break.find({ beat: beatId });
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  try {
    setBeatHasUpdate(beatId, false);
    res.status(200).json(breaks);
  } catch (error) {
    const err = new HttpError("Error Fetching Breaks " + error, 401);
    return next(error);
  }
};

const CreateBreak = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);

  const beatid = req?.params?.beatId;

  const { name, minutes } = req.body;
  try {
    const breakObj = new Break({
      user: userData.organization,
      name,
      minutes,
      beat: beatid,
    });

    const beatData = await Beat.findById(beatid);

    Log.create({
      user: userData.organization,
      beat: beatid,
      message: `A new break: ${breakObj?.name} was created for beat:${beatData?.name}`,
      type: "Break Action",
    });

    await breakObj.save();

    res.status(201).json(breakObj);
  } catch (error) {
    console.error("Error creating break:", error);
    throw error;
  }
};

const UpdateBreak = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { breakId } = req?.params;
  const { name, minutes } = req.body;
  try {
    await Break.findByIdAndUpdate(breakId, {
      name,
      minutes,
    });

    const breakObj = await Break.findById(breakId);
    const beat = await Beat.findById(breakObj.beat);
    const now = new Date();
    beat.lastseen = now;
    beat.save();

    res.status(200).json(breakObj);
  } catch (error) {
    console.error("Error updating break:", error);
    throw error;
  }
};

const DeleteBreak = async (req, res, next) => {
  try {
    const { breakId } = req?.params;
    await Break.findByIdAndDelete(breakId);
    res.status(200).json({ status: true });
  } catch (error) {
    console.error("Error deleting break:", error);
    throw error;
  }
};

const Connection = async (req, res, next) => {
  res.status(200).json({ isconnected: true });
};
module.exports = {
  CreatePoint,
  DeletePoint,
  UpdatePoint,
  GetGuards,
  CompletePatrol,
  UploadPatrolRecords,
  CreatePatrol,
  UpdatePatrol,
  DeletePatrol,
  ClockIn,
  StartPatrol,
  ClockOut,
  GetPoints,
  GetPatrols,
  CheckForUpdate,
  GetBeat,
  Connection,
  AbandonPatrol,
  DeletePatrolInstance,
  TakeBreak,
  OffBreak,
  getCurrentSubscriptionForUser,
  deActivateBeat,
  setBeatHasUpdate,
  getBeatHasUpdate,
  getBeatHasBypassRequest,
  CreateBreak,
  GetBreaks,
  DeleteBreak,
  UpdateBreak,
  InterruptPatrol,
};
