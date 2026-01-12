const express = require("express");
const bodyParser = require("body-parser");
const User = require("../../models/user-model");
const Role = require("../../models/roleModel");
const HttpError = require("../../models/error-model");
const bcrypt = require("bcryptjs");
const Log = require("../../models/log-model");
const GuardModel = require("../../models/GuardModel");
const { sendNotificationMail } = require("../../Emails/mail-service");

const app = express();
app.use(bodyParser.json());

const GetGuards = async (req, res, next) => {
  const { organization, page = 1, limit = 10, isactive } = req.query;

  const matchConditions = {};

  if (organization) {
    matchConditions.user = organization;
  }
  if (isactive) {
    matchConditions.isactive = isactive;
  }

  const userid = req?.user?.userId;

  let guards;
  try {
    guards = await GuardModel.find(matchConditions)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate("user")
      .populate("beat");

    const totalGuards = await GuardModel.countDocuments(matchConditions);
    if (!guards) {
      return next(new HttpError("Invalid User", 401));
    }

    return res.json({
      data: guards,
      total: totalGuards,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

const CreateGuard = async (req, res, next) => {
  const organizationId = req?.params?.organizationId;
  console.log(req.body);

  const { name, phone } = req.body;
  const organizationData = await User.findById(organizationId);
  try {
    if (!organizationData) {
      const error = new HttpError("Invalid Organization", 401);
      return next(error);
    }

    const newGuard = new GuardModel({
      name,
      phone,
      user: organizationId,
    });

    const savedGuard = await newGuard.save();
    organizationData.guards = [...organizationData.guards, savedGuard._id];

    // Log.create({
    //   guard: newGuard._id,
    //   user: organizationData._id,
    //   message: `A new guard: ${newGuard.name} was created by ${userData.name}`,
    //   type: "Guard Action",
    // });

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
    res.status(201).json({ success: true });
  } catch (error) {
    const err = new HttpError("Could Not Create Guards " + error, 500);
    return next(err);
  }
};

exports.GetGuards = GetGuards;
exports.CreateGuard = CreateGuard;
