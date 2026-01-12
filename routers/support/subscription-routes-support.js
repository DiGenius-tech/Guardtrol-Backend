const express = require("express");
const SupportAuth = require("../../middleware/support/support-auth");
const subscriptionController_Support = require("../../controllers/support/subscription-controller-support");

const subscriptionRouter_Support = express.Router();

subscriptionRouter_Support.use(SupportAuth);

subscriptionRouter_Support.get(
  "/",
  subscriptionController_Support.GetSubscriptions
);

subscriptionRouter_Support.post(
  "/:organizationId",
  subscriptionController_Support.CreateSubscription
);

module.exports = subscriptionRouter_Support;
