const express = require("express");
const SupportAuth = require("../../middleware/support/support-auth");
const patrolController_Support = require("../../controllers/support/patrol-controller-support");

const patrolRouter_Support = express.Router();

patrolRouter_Support.use(SupportAuth);

patrolRouter_Support.get("/", patrolController_Support.GetPatrols);

module.exports = patrolRouter_Support;
