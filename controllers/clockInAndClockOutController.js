const ClockLogModel = require("../models/ClockLog-Model");

const GetClockLogs = async (req, res) => {
  try {
    const userid = req?.userData?.userId;
    const userData = await User.findById(userid);

    const clockLogs = await ClockLogModel.find({
      beat: req.query.beatId,
      user: userData.organization,
    });

    return res.status(200).json(clockLogs);
  } catch (error) {
    console.error("Error fetching updating user:", error);
    return res
      .status(500)
      .json({ status: "error", error: "Internal server error" });
  }
};

module.exports = {
  GetClockLogs,
};
