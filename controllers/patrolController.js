const Patrol = require("../models/patrolModel");
const PatrolInstance = require("../models/patrolInstanceModel");
const User = require("../models/user-model");
const mailer = require("../Emails/EmailController");
const { formatNumberWithCommas } = require("../Utils/Functions");
const BeatModel = require("../models/BeatModel");
const Log = require("../models/log-model");
const Role = require("../models/roleModel");
const HttpError = require("../models/error-model");
const { ObjectId } = require("mongodb");
const GuardModel = require("../models/GuardModel");
const { setBeatHasUpdate } = require("./mobileController");

const createPatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { name, points, startTime } = req.body;
  try {
    const patrol = new Patrol({
      user: userData.organization,
      name,
      time: startTime,
      points,
    });

    // const beatData = await BeatModel.findById(beatId);

    // Log.create({
    //   user: userData.organization,
    //   beat,
    //   message: `A new patrol: ${patrol.name} was created for beat:${beatData.name} `,
    //   type: "Patrol Action",
    // });
    await patrol.save();

    res.status(200).json(patrol);
  } catch (error) {
    console.error("Error creating patrol:", error);
    throw error;
  }
};

const updatePatrol = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const userData = await User.findById(userid);
  const { patrolId } = req?.params;
  const { name, points, guards, frequency, description, timetocompletepatrol } =
    req.body;

  try {
    await Patrol.findByIdAndUpdate(patrolId, {
      name,
      points,
      guards,
      frequency,
      description,
      timetocompletepatrol,
    });

    const patrol = await Patrol.findById(patrolId);
    await setBeatHasUpdate(patrol.beat, true);

    res.status(200).json(patrol);
  } catch (error) {
    console.error("Error creating patrol:", error);
    throw error;
  }
};

const getPatrolsForUser = async (req, res, next) => {
  try {
    const userid = req?.userData?.userId;
    const userData = await User.findById(userid);
    const patrols = await Patrol.find({ user: userData.organization })
      .populate("points")
      .populate("guards");
    res.status(200).json(patrols);
  } catch (error) {
    console.error("Error fetching patrols:", error);
    throw error;
  }
};

const getPatrolInstances = async (req, res, next) => {
  const { organizationId } = req.params;
  const userid = req?.userData?.userId;

  const {
    page = 1,
    limit = 10,
    startDate,
    endDate,
    guardName,
    beatId,
    status,
  } = req.query;

  try {
    const matchConditions = { user: organizationId };

    if (startDate || endDate) {
      if (startDate) {
        matchConditions.starttime = {
          $gte: new Date(startDate),
        };
      }

      if (endDate) {
        matchConditions.starttime = {
          ...matchConditions.starttime,
          $lte: new Date(endDate),
        };
      }
    }

    if (guardName) {
      const guards = await GuardModel.find({
        name: new RegExp(guardName, "i"),
      });
      const guardIds = guards.map((guard) => guard._id);
      matchConditions.guard = { $in: guardIds };
    }

    if (beatId) {
      matchConditions.beat = beatId;
    }

    if (status) {
      if (status === "abandoned") {
        matchConditions.abandonedby = {
          $exists: true,
          $ne: null,
        };
      } else if (status === "completed") {
        matchConditions.status = "completed";
      } else if (status === "pending") {
        matchConditions.status = "pending";
      } else {
        matchConditions.status = status;
      }
    }

    const userRole = await Role.findOne({
      user: userid,
      organization: organizationId,
    });

    if (!userRole) {
      return next(new HttpError("Invalid organization for user", 404));
    }
    console.log(matchConditions);
    if (userRole.name === "Supervisor" || userRole.name === "Client") {
      const assignedBeats = userRole.assignedBeats;
      const patrolInstances = await PatrolInstance.find({
        beat: { $in: assignedBeats },
        ...matchConditions,
      })
        .sort({ starttime: -1 })
        .skip((page - 1) * limit)
        .limit(+limit)
        .populate("beat")
        .populate("guard")
        .populate("patrol")
        .populate("abandonedby");

      const total = await PatrolInstance.countDocuments({
        beat: { $in: assignedBeats },
        ...matchConditions,
      });

      res.json({
        patrols: patrolInstances,
        total,
        page,
        limit,
      });
    } else {
      const patrolInstances = await PatrolInstance.find(matchConditions)
        .sort({ starttime: -1 })
        .skip((page - 1) * limit)
        .limit(+limit)
        .populate("beat")
        .populate("guard")
        .populate("patrol")
        .populate("abandonedby");

      const total = await PatrolInstance.countDocuments(matchConditions);

      res.json({
        patrols: patrolInstances,
        total,
        page,
        limit,
      });
    }
  } catch (error) {
    console.error("Error fetching patrol instances:", error);
    next(new HttpError("Fetching patrol instances failed", 500));
  }
};

const deletePatrol = async (req, res, next) => {
  try {
    const userid = req?.userData?.userId;
    const userData = await User.findById(userid);
    const { patrolId } = req.params;
    await Patrol.findByIdAndDelete(patrolId);
    res.status(200).json({ status: true });
  } catch (error) {
    console.error("Error deleting patrols:", error);
    throw error;
  }
};

module.exports = {
  createPatrol,
  deletePatrol,
  getPatrolsForUser,
  getPatrolInstances,
  updatePatrol,
};
