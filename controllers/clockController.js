const Clock = require("../models/ClockLog-Model");
const Guard = require("../models/GuardModel");
const Log = require("../models/log-model");
const Beat = require("../models/BeatModel");
const { handleFormatDate } = require("../Utils/Functions");
const { formatDateTime } = require("../Utils/dateUtils");

const clockOut = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const { guard, messagetype, beat, message } = req.body;
  try {
    const clockInstance = new Clock({
      user: userid,
      guard,
      messagetype,
      type: "clock out",
      beat,
      message,
    });

    const guardData = await Guard.findById(guard);
    guardData.status = "off duty";
    guardData.save();
    const beatData = await Beat.findById(guard);
    await clockInstance.save();

    Log.create({
      user: userid,
      beat,
      message: `${guardData.name} clocked out of Beat "${beatData.name}" at ${
        clockInstance.createdAt && formatDateTime(clockInstance.createdAt)
      }`,
      type: "Clock Action",
    });

    res.status(200).json(clockInstance);
  } catch (error) {
    console.error("Error creating invoice:", error);
    throw error;
  }
};

const clockIn = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const { guard, messagetype, beat, message } = req.body;
  try {
    const clockInstance = new Clock({
      user: userid,
      guard,
      messagetype,
      type: "clock in",
      beat,
      message,
    });

    const guardData = await Guard.findById(guard);
    guardData.status = "on duty";
    guardData.save();

    const beatData = await Beat.findById(guard);
    await clockInstance.save();

    Log.create({
      user: userid,
      beat,
      message: `${guardData.name} clocked in at Beat "${beatData.name}" by ${
        clockInstance.createdAt && formatDateTime(clockInstance.createdAt)
      }`,
      type: "Clock Action",
    });

    res.status(200).json(clockInstance);
  } catch (error) {
    console.error("Error creating invoice:", error);
    throw error;
  }
};

module.exports = {
  clockOut,
  clockIn,
};
