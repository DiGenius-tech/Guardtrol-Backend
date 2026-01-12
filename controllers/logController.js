const Patrol = require("../models/patrolModel");
const mailer = require("../Emails/EmailController");
const { formatNumberWithCommas } = require("../Utils/Functions");
const Log = require("../models/log-model");
const { ObjectId } = require("mongodb");
const User = require("../models/user-model");
const HttpError = require("../models/error-model");
const Role = require("../models/roleModel");
const Beat = require("../models/BeatModel");

const fetchLog = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const organizationId = req.params.organizationId;
  let userData;
  let userRole;

  try {
    userData = await User.findById(userid).populate("roles");
  } catch (error) {
    console.error("Error fetching user data:", error);
    return next(new HttpError("Fetching user data failed", 500));
  }

  if (!userData) {
    return next(new HttpError("User not found", 404));
  }

  try {
    if (userRole.name === "Supervisor") {
      const assignedBeats = userRole.assignedBeats;

      const beats = await Beat.find({
        _id: { $in: assignedBeats },
        user: organizationId,
      });
      userGuards = beats.flatMap((beat) => beat.guards);

      const logs = await Log.find({
        $or: [{ beat: { $in: assignedBeats } }, { guard: { $in: userGuards } }],
      })
        .sort({ createdAt: -1 })
        .populate("beat")
        .populate("guard")
        .populate("clockInstance");

      return res.status(200).json(logs);
    }

    const logs = await Log.find({ user: userData.organization })
      .sort({ createdAt: -1 })
      .populate("beat")
      .populate("guard")
      .populate("clockInstance");

    res.status(200).json(logs);
  } catch (error) {
    console.error("Error fetching logs:", error);
    return next(new HttpError("Fetching logs failed", 500));
  }
};

const fetchTimelineLogs = async (req, res, next) => {
  const { organizationId } = req.params;
  const userid = req?.userData?.userId;

  const {
    startDate,
    endDate,
    type,
    selectedEntity,
    entityType,
    page = 1,
    limit = 10,
    where = null,
  } = req.query;

  try {
    const matchConditions = {
      user: organizationId,
    };

    if (startDate && endDate) {
      matchConditions.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    if (type) {
      matchConditions.type = type;
    }

    if (where) {
      if (where === "beat") {
        matchConditions.beat = { $ne: null };
      } else if (where === "guard") {
        matchConditions.guard = { $ne: null };
      }
    }

    if (entityType && selectedEntity) {
      matchConditions[entityType] = selectedEntity;
    }

    const userRole = await Role.findOne({
      user: userid,
      organization: organizationId,
    });

    if (!userRole) {
      return next(new HttpError("Invalid organization for user", 404));
    }

    if (userRole.name === "Supervisor" || userRole.name === "Client") {
      const assignedBeats = userRole.assignedBeats;

      const beats = await Beat.find({
        _id: { $in: assignedBeats },
        ...matchConditions,
      });
      userGuards = beats.flatMap((beat) => beat.guards);

      const logs = await Log.find({
        $or: [{ beat: { $in: assignedBeats } }, { guard: { $in: userGuards } }],
      })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .populate("beat")
        .populate("guard")
        .populate("clockInstance");

      const totalLogs = await Log.countDocuments({
        $or: [{ beat: { $in: assignedBeats } }, { guard: { $in: userGuards } }],
      });

      return res.json({
        logs,
        total: totalLogs,
        page: Number(page),
        limit: Number(limit),
      });
      // res.status(200).json(logs);
    } else {
      const logs = await Log.find(matchConditions)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .populate("beat")
        .populate("guard")
        .populate("clockInstance");

      const totalLogs = await Log.countDocuments(matchConditions);

      res.json({
        logs,
        total: totalLogs,
        page: Number(page),
        limit: Number(limit),
      });
    }
  } catch (error) {
    console.error("Error fetching logs:", error);
    next(new HttpError("Fetching logs failed", 500));
  }
};

module.exports = {
  fetchLog,
  fetchTimelineLogs,
};
