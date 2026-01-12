const Point = require("../models/pointModel");
const User = require("../models/user-model");
const mailer = require("../Emails/EmailController");
const { formatNumberWithCommas } = require("../Utils/Functions");
const Log = require("../models/log-model");
const BeatModel = require("../models/BeatModel");
const { sendNotificationMail } = require("../Emails/mail-service");

const createPoint = async (req, res, next) => {
  const userid = req?.userData?.userId;

  const subUser = await User.findById(userid);
  const userData = await User.findById(subUser.organization);

  const { name, coordinates, imageUrl, beatId } = req.body;
  try {
    const point = new Point({
      user: subUser.organization,
      name,
      coordinates,
      imageUrl,
      beat: beatId,
    });

    await point.save();
    const beatData = await BeatModel.findById(beatId);

    Log.create({
      user: subUser.organization,
      beat,
      message: `A new point: ${point.name} was created for beat:${
        beatData.name
      } with coordinates of longitude ${JSON.parse(
        coordinates.longitude
      )} and latitude ${JSON.parse(coordinates?.latitude)}`,
      type: "Point Action",
    });

    await sendNotificationMail({
      name: userData.name,
      subject: "New Point Created",
      header: "New Point Created",
      message: "This Is too notify you that a new beat point has been created",
      email: userData.email,
      date: point.createdat.toLocaleDateString(),
      title: "Point Successful",
      amount: `₦${formatNumberWithCommas(totalamount)}`,
    });

    res.status(201).json(point);
  } catch (error) {
    console.error("Error creating point:", error);
    throw error;
  }
};

const updatePoint = async (req, res, next) => {
  const userid = req?.userData?.userId;

  const { _id: pointId, name, coordinates, imageUrl } = req.body;
  try {
    const userData = await User.findById(userid);
    await Point.findByIdAndUpdate(pointId, {
      user: userData.organization,
      name,
      coordinates,
      imageUrl,
    });

    const point = await Point.findById(pointId);

    // await mailer.sendPointMail({
    //   name: userData.name,
    //   subject: "Guardtrol Point Update",
    //   email: userData.email,
    //   plan: plan ? plan : "",
    //   date: point.createdat.toLocaleDateString(),
    //   title: "Point Update Successful",
    //   beats: point.maxbeats,
    //   amount: `₦${formatNumberWithCommas(totalamount)}`,
    // });

    res.status(200).json(point);
  } catch (error) {
    console.error("Error creating point:", error);
    throw error;
  }
};

const getPointsForUser = async (req, res, next) => {
  try {
    const userid = req?.userData?.userId;
    const userData = await User.findById(userid);
    const points = await Point.find({ user: userData.organization });
    res.status(200).json(points);
  } catch (error) {
    console.error("Error fetching points:", error);
    throw error;
  }
};

const deletePoint = async (req, res, next) => {
  try {
    const { pointId } = req.params;
    await Point.findByIdAndDelete(pointId);
    res.status(200).json({ status: true });
  } catch (error) {
    console.error("Error deleting points:", error);
    throw error;
  }
};

module.exports = {
  createPoint,
  deletePoint,
  getPointsForUser,
  updatePoint,
};
