const express = require("express");
const bodyParser = require("body-parser");
const User = require("../../models/user-model");
const Role = require("../../models/roleModel");
const HttpError = require("../../models/error-model");
const mailer = require("../../Emails/EmailController");
const GuardModel = require("../../models/GuardModel");
const bcrypt = require("bcryptjs");
const Log = require("../../models/log-model");
const BeatModel = require("../../models/BeatModel");
const { sendNotificationMail } = require("../../Emails/mail-service");

const app = express();
app.use(bodyParser.json());

const CreateBeat = async (req, res, next) => {
  const { organizationId } = req?.params;
  const beat = req.body;

  let organizationData;
  try {
    organizationData = await User.findById(organizationId);
  } catch (error) {
    const err = new HttpError("Invalid organization" + error, 401);
    return next(err);
  }
  if (!organizationData) {
    const error = new HttpError("Invalid Organization", 401);
    return next(error);
  }

  try {
    const newBeat = new BeatModel({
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

    res.status(201).json({ success: true });
  } catch (error) {
    const err = new HttpError("Could not create beat " + error, 500);
    return next(err);
  }
};

const GetBeats = async (req, res, next) => {
  const { organization, page = 1, limit = 10, isactive } = req.query;

  const matchConditions = {};

  if (organization) {
    matchConditions.user = organization;
  }
  if (isactive) {
    matchConditions.isactive = isactive;
  }

  let beats;
  try {
    beats = await BeatModel.find(matchConditions)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const totalBeats = await BeatModel.countDocuments(matchConditions);
    if (!beats) {
      return next(new HttpError("Invalid User", 401));
    }

    return res.json({
      data: beats,
      total: totalBeats,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

exports.GetBeats = GetBeats;
exports.CreateBeat = CreateBeat;
