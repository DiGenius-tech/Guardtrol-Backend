const express = require("express");
const { check } = require("express-validator");
const rolesController = require("../controllers/rolesController");
const auth = require("../middleware/auth");

const rolesRouter = express.Router();

rolesRouter.use(auth);

rolesRouter.get(
  "/user-role/:organizationId",
  rolesController.getUserOrganizationRole
);

module.exports = rolesRouter;
