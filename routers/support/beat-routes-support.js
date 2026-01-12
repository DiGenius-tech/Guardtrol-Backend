const express = require("express");
const SupportAuth = require("../../middleware/support/support-auth");
const beatController_Support = require("../../controllers/support/beat-controller-support");

const beatRouter_Support = express.Router();

beatRouter_Support.use(SupportAuth);

beatRouter_Support.get("/", beatController_Support.GetBeats);
beatRouter_Support.post("/:organizationId", beatController_Support.CreateBeat);

module.exports = beatRouter_Support;
