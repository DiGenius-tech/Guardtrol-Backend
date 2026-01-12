const express = require("express");
const SupportAuth = require("../../middleware/support/support-auth");
const pointController_Support = require("../../controllers/support/point-controller-support");

const pointRouter_Support = express.Router();

pointRouter_Support.use(SupportAuth);

pointRouter_Support.get("/", pointController_Support.GetPoints);

module.exports = pointRouter_Support;
