const express = require("express");
const SupportAuth = require("../../middleware/support/support-auth");
const supportController_Support = require("../../controllers/support/support-user-controller-support");

const supportUserRouter_Support = express.Router();

supportUserRouter_Support.use(SupportAuth);

supportUserRouter_Support.get("/", supportController_Support.GetSupportUsers);
supportUserRouter_Support.post(
  "/",
  supportController_Support.CreateSupportUser
);

module.exports = supportUserRouter_Support;
