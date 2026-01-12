const express = require("express");
const { check } = require("express-validator");
const reportController = require("../controllers/reportController");
const auth = require("../middleware/auth");

const reportRouter = express.Router();

reportRouter.use(auth);

reportRouter.get(
  "/beat-history/:organizationId",
  reportController.fetchBeatHistory
);
reportRouter.get(
  "/guard-history/:organizationId",
  reportController.fetchGuardHistory
);

module.exports = reportRouter;
