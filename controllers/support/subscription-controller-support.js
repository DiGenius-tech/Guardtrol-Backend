const express = require("express");
const bodyParser = require("body-parser");
const User = require("../../models/user-model");
const Role = require("../../models/roleModel");
const HttpError = require("../../models/error-model");
const mailer = require("../../Emails/EmailController");
const GuardModel = require("../../models/GuardModel");
const bcrypt = require("bcryptjs");
const Log = require("../../models/log-model");
const SubcriptionModel = require("../../models/subscriptionModel");
const { sendNotificationMail } = require("../../Emails/mail-service");

const app = express();
app.use(bodyParser.json());

const GetSubscriptions = async (req, res, next) => {
  const {
    organization,
    startsAt,
    expiresat,
    page = 1,
    limit = 10,
    plan,
    type,
  } = req.query;

  const matchConditions = {};

  if (organization) {
    matchConditions.user = organization;
  }
  if (type === "active") {
    matchConditions.expiresat = { $gte: new Date().toISOString() };
    matchConditions.startsAt = { $lte: new Date().toISOString() };
  }

  // $or: [
  //   { startsAt: { $gt: new Date() } }, // Subscription hasn't started yet
  //   { expiresat: { $lt: new Date() } }, // Subscription has expired
  // ],
  if (type === "inactive") {
    // matchConditions.expiresat = { $gt: new Date().toISOString() };
    // matchConditions.startsAt = { $lt: new Date().toISOString() };
    matchConditions.$or = [
      { startsAt: { $gt: new Date() } }, // Subscription hasn't started yet
      { expiresat: { $lt: new Date() } }, // Subscription has expired
    ];
  }

  if (type === "demo") {
    matchConditions.plan = "free trial";
    matchConditions.expiresat = { $gte: new Date().toISOString() };
    matchConditions.startsAt = { $lte: new Date().toISOString() };
  }

  // if (plan) {
  //   matchConditions.plan = plan;
  // }

  let subscriptions;
  try {
    subscriptions = await SubcriptionModel.find(matchConditions)
      .populate("user")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const totalSubscriptions = await SubcriptionModel.countDocuments(
      matchConditions
    );
    if (!subscriptions) {
      return next(new HttpError("Invalid User", 401));
    }

    return res.json({
      data: subscriptions,
      total: totalSubscriptions,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
};

const CreateSubscription = async (req, res, next) => {
  const { organizationId } = req?.params;
  const subscription = req.body;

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
    const newSubscription = new SubcriptionModel({
      name: subscription.name,
      plan: subscription.plan,
      maxextraguards: subscription.maxextraguards,
      maxbeats: subscription.maxbeats,
      expiresat: subscription.expiresat,
      startsAt: subscription.startsAt,
      user: organizationId,
      totalamount: subscription.totalamount,
    });

    const savedSubscription = await newSubscription.save();
    organizationData.subscriptions = [
      ...organizationData.subscriptions,
      savedSubscription._id,
    ];

    await organizationData.save();

    // await Log.create({
    //   user: organizationData._id,
    //   subscription: savedSubscription._id,
    //   message: `Beat: ${newBeat.name} was created`,
    //   type: "Beat Action",
    // });

    await mailer.sendSubscriptionMail({
      name: organizationData.name,
      subject: "Guardtrol Subscription",
      email: organizationData.email,
      plan: plan?.type,
      startsAt: formatDateTime(newSubscription?.startsAt),
      expiresat: formatDateTime(newSubscription?.expiresat),
      date: formatDateTime(newSubscription.createdat),
      title: "Subscription Successful",
      beats: newSubscription.maxbeats,
      guards: newSubscription.maxextraguards,
      amount: `₦${formatNumberWithCommas(plan?.amount)}`,
    });

    res.status(201).json({ success: true });
  } catch (error) {
    const err = new HttpError("Could not create subscription " + error, 500);
    return next(err);
  }
};
exports.GetSubscriptions = GetSubscriptions;
exports.CreateSubscription = CreateSubscription;
