const HttpError = require("../models/error-model");
const PatrolInstance = require("../models/patrolInstanceModel");
const User = require("../models/user-model");
const Log = require("../models/log-model");
const { default: mongoose } = require("mongoose");

const fetchBeatHistory = async (req, res, next) => {
  const { organizationId } = req.params;
  const { page = 1, limit = 10, beatId, startDate, endDate } = req.query;

  try {
    const matchConditions = {
      user: new mongoose.Types.ObjectId(organizationId),
    };
    if (beatId) matchConditions.beat = new mongoose.Types.ObjectId(beatId);
    if (startDate && endDate) {
      matchConditions.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const aggregationPipeline = [
      { $match: matchConditions },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "beats",
          localField: "beat",
          foreignField: "_id",
          as: "beat",
        },
      },
      {
        $lookup: {
          from: "guards",
          localField: "guard",
          foreignField: "_id",
          as: "guard",
        },
      },
      { $unwind: { path: "$beat", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$guard", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$beat._id",
          beatName: { $first: "$beat.name" },
          totalPatrols: { $sum: 1 },
          completedPatrols: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
          abandonedPatrols: {
            $sum: { $cond: [{ $eq: ["$status", "abandoned"] }, 1, 0] },
          },
          patrols: {
            $push: {
              guardId: "$guard._id",
              status: "$status",
              createdAt: "$createdAt",
            },
          },
        },
      },
      {
        $match: {
          beatName: { $exists: true, $ne: null }, // Ensure beat name exists and is not null
        },
      },
      {
        $facet: {
          paginatedResults: [
            { $skip: (Number(page) - 1) * Number(limit) },
            { $limit: Number(limit) },
          ],
          totalCount: [{ $count: "count" }],
        },
      },
    ];

    const [aggregationResults] = await PatrolInstance.aggregate(
      aggregationPipeline
    );

    const paginatedData = aggregationResults.paginatedResults;
    const total = aggregationResults.totalCount[0]?.count || 0;

    // Fetch logs for paginated beat IDs
    const beatIds = paginatedData.map((patrol) => patrol._id);
    const logs = await Log.find({
      beat: { $in: beatIds },
      message: { $regex: /(clocked in|clocked out)/i },
    })
      .select("beat guard message createdAt")
      .lean();

    // Process logs and calculate averages
    const beatLogMap = new Map();
    logs.forEach((log) => {
      const beatId = log.beat.toString();
      if (!beatLogMap.has(beatId)) {
        beatLogMap.set(beatId, { clockInTimes: [], clockOutTimes: [] });
      }
      const beatLog = beatLogMap.get(beatId);
      if (log.message.toLowerCase().includes("clocked in")) {
        beatLog.clockInTimes.push(new Date(log.createdAt));
      } else if (log.message.toLowerCase().includes("clocked out")) {
        beatLog.clockOutTimes.push(new Date(log.createdAt));
      }
    });

    const calculateAverage = (times) => {
      if (times.length === 0) return "N/A";
      const avgMilliseconds =
        times.reduce((sum, time) => sum + time.getTime(), 0) / times.length;
      return new Date(avgMilliseconds).toISOString().substr(11, 8);
    };

    const resultsWithLogs = paginatedData.map((patrol) => {
      const beatLog = beatLogMap.get(patrol?._id?.toString()) || {
        clockInTimes: [],
        clockOutTimes: [],
      };
      return {
        ...patrol,
        avgClockInTime: calculateAverage(beatLog.clockInTimes),
        avgClockOutTime: calculateAverage(beatLog.clockOutTimes),
      };
    });

    res.json({
      patrols: resultsWithLogs,
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.error("Error fetching data:", error);
    next(new HttpError("Fetching data failed", 500));
  }
};

const fetchGuardHistory = async (req, res, next) => {
  const { organizationId } = req.params;
  const { page = 1, limit = 10, startDate, endDate, searchQuery } = req.query;

  try {
    // Convert organizationId to ObjectId for matching
    const matchConditions = {
      user: new mongoose.Types.ObjectId(organizationId),
    };

    if (startDate && endDate) {
      matchConditions.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    if (searchQuery) {
      matchConditions["guard.name"] = { $regex: new RegExp(searchQuery, "i") }; // Case-insensitive regex
    }

    const aggregationPipeline = [
      { $match: matchConditions },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "guards",
          localField: "guard",
          foreignField: "_id",
          as: "guard",
        },
      },
      { $unwind: { path: "$guard", preserveNullAndEmptyArrays: false } }, // Ensure valid guards
      {
        $group: {
          _id: "$guard._id",
          guardName: { $first: "$guard.name" },
          totalPatrols: { $sum: 1 },
          completedPatrols: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
          abandonedPatrols: {
            $sum: { $cond: [{ $eq: ["$status", "abandoned"] }, 1, 0] },
          },
          patrols: {
            $push: {
              status: "$status",
              createdAt: "$createdAt",
            },
          },
        },
      },
      {
        $facet: {
          paginatedResults: [
            { $skip: (Number(page) - 1) * Number(limit) },
            { $limit: Number(limit) },
          ],
          totalCount: [{ $count: "count" }],
        },
      },
    ];

    const [aggregationResults] = await PatrolInstance.aggregate(
      aggregationPipeline
    );

    const paginatedData = aggregationResults.paginatedResults;
    const total = aggregationResults.totalCount[0]?.count || 0;

    const guardIds = paginatedData.map((patrol) => patrol._id);
    const logs = await Log.find({
      guard: { $in: guardIds },
      message: { $regex: /(clocked in|clocked out)/i },
    })
      .select("guard message createdAt")
      .lean();

    const guardLogMap = new Map();
    logs.forEach((log) => {
      const guardId = log.guard.toString();
      if (!guardLogMap.has(guardId)) {
        guardLogMap.set(guardId, { clockInTimes: [], clockOutTimes: [] });
      }
      const guardLog = guardLogMap.get(guardId);
      if (log.message.toLowerCase().includes("clocked in")) {
        guardLog.clockInTimes.push(new Date(log.createdAt));
      } else if (log.message.toLowerCase().includes("clocked out")) {
        guardLog.clockOutTimes.push(new Date(log.createdAt));
      }
    });

    const calculateAverage = (times) => {
      if (times.length === 0) return "N/A";
      const avgMilliseconds =
        times.reduce((sum, time) => sum + time.getTime(), 0) / times.length;
      return new Date(avgMilliseconds).toISOString().substr(11, 8);
    };

    const resultsWithLogs = paginatedData.map((patrol) => {
      const guardLog = guardLogMap.get(patrol._id.toString()) || {
        clockInTimes: [],
        clockOutTimes: [],
      };
      return {
        ...patrol,
        avgClockInTime: calculateAverage(guardLog.clockInTimes),
        avgClockOutTime: calculateAverage(guardLog.clockOutTimes),
      };
    });

    res.json({
      patrols: resultsWithLogs,
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.error("Error fetching data:", error);
    next(new HttpError("Fetching data failed", 500));
  }
};

module.exports = {
  fetchBeatHistory,
  fetchGuardHistory,
};
