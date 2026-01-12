const express = require("express");
const bodyParser = require("body-parser");
const SupportUserModel = require("../../models/support-model");
const Role = require("../../models/roleModel");
const HttpError = require("../../models/error-model");
const bcrypt = require("bcryptjs");
const Log = require("../../models/log-model");
const GuardModel = require("../../models/GuardModel");
const { sendNotificationMail } = require("../../Emails/mail-service");

const app = express();
app.use(bodyParser.json());

const GetSupportUsers = async (req, res, next) => {
  const { page = 1, limit = 10, search, notPaginate } = req.query;

  const matchConditions = {};
  if (search) {
    const searchRegex = new RegExp(search, "i"); // 'i' for case-insensitive
    matchConditions.$or = [
      { email: searchRegex },
      { role: searchRegex },
      { name: searchRegex },
    ];
  }
  let supportUsers;
  try {
    if (notPaginate) {
      supportUsers = await SupportUserModel.find(matchConditions).sort({
        createdAt: -1,
      });
    } else {
      supportUsers = await SupportUserModel.find(matchConditions)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit));
    }

    const totalSupportUsers = await SupportUserModel.countDocuments(
      matchConditions
    );
    if (!supportUsers) {
      return next(new HttpError("Invalid User", 401));
    }

    return res.json({
      data: supportUsers,
      total: totalSupportUsers,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

const CreateSupportUser = async (req, res, next) => {
  const { email, name, role, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 12);

    const newSupportUser = new SupportUserModel({
      email,
      name,
      password: hashedPassword,
      role,
    });

    await newSupportUser.save();

    res.status(201).json({ success: true });
  } catch (error) {
    const err = new HttpError("Could Not Create SupportUsers " + error, 500);
    return next(err);
  }
};

exports.GetSupportUsers = GetSupportUsers;
exports.CreateSupportUser = CreateSupportUser;
