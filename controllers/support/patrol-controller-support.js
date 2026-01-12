const express = require("express");
const bodyParser = require("body-parser");
const User = require("../../models/user-model");
const Role = require("../../models/roleModel");
const HttpError = require("../../models/error-model");
const bcrypt = require("bcryptjs");
const Log = require("../../models/log-model");
const PatrolModel = require("../../models/patrolModel");
const { sendNotificationMail } = require("../../Emails/mail-service");

const app = express();
app.use(bodyParser.json());

const GetPatrols = async (req, res, next) => {
  const { organization, page = 1, limit = 10 } = req.query;

  const matchConditions = {};

  if (organization) {
    matchConditions.user = organization;
  }

  const userid = req?.user?.userId;

  let patrols;
  try {
    patrols = await PatrolModel.find(matchConditions)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate("user")
      .populate("beat");

    const totalPatrols = await PatrolModel.countDocuments(matchConditions);
    if (!patrols) {
      return next(new HttpError("Invalid User", 401));
    }

    return res.json({
      data: patrols,
      total: totalPatrols,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

exports.GetPatrols = GetPatrols;
