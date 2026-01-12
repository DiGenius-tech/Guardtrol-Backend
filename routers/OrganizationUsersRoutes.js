const express = require("express");
const Auth = require("../middleware/auth");
const OrganizationUsersController = require("../controllers/OrganizationUsersController");

const OrganizationUsersRoutes = express.Router();

OrganizationUsersRoutes.use(Auth);
OrganizationUsersRoutes.post("/", OrganizationUsersController.AddUser);

OrganizationUsersRoutes.patch(
  "/:organizationid/:userid",
  OrganizationUsersController.EditUser
);
OrganizationUsersRoutes.get("/", OrganizationUsersController.GetUsers);
OrganizationUsersRoutes.delete(
  "/:organizationid/:userid",
  OrganizationUsersController.DeleteUser
);

module.exports = OrganizationUsersRoutes;
