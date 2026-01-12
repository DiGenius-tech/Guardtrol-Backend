const express = require("express");
const bodyParser = require("body-parser");
const User = require("../../models/user-model");
const Role = require("../../models/roleModel");
const HttpError = require("../../models/error-model");
const bcrypt = require("bcryptjs");
const Log = require("../../models/log-model");
const PointModel = require("../../models/pointModel");
const { sendNotificationMail } = require("../../Emails/mail-service");

const app = express();
app.use(bodyParser.json());

const GetPoints = async (req, res, next) => {
  const { organization, page = 1, limit = 10 } = req.query;

  const matchConditions = {};

  if (organization) {
    matchConditions.user = organization;
  }

  const userid = req?.user?.userId;

  let points;
  try {
    points = await PointModel.find(matchConditions)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate("user")
      .populate("beat");

    const totalPoints = await PointModel.countDocuments(matchConditions);
    if (!points) {
      return next(new HttpError("Invalid User", 401));
    }

    return res.json({
      data: points,
      total: totalPoints,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

exports.GetPoints = GetPoints;
