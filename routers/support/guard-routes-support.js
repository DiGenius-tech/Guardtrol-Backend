const express = require("express");
const SupportAuth = require("../../middleware/support/support-auth");
const guardController_Support = require("../../controllers/support/guard-controller-support");

const guardRouter_Support = express.Router();

guardRouter_Support.use(SupportAuth);

guardRouter_Support.get("/", guardController_Support.GetGuards);
guardRouter_Support.post(
  "/:organizationId",
  guardController_Support.CreateGuard
);

module.exports = guardRouter_Support;
