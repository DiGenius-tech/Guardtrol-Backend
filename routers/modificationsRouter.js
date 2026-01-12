const express = require("express");
const { check } = require("express-validator");
const modificationsController = require("../controllers/modificationController");
const auth = require("../middleware/auth");

const modificationsRouter = express.Router();

modificationsRouter.use(auth);

modificationsRouter.get(
  "/all/:organizationId",
  modificationsController.getAllModifications
);
modificationsRouter.get(
  "/pending/:organizationId",
  modificationsController.getPendingModifications
);
modificationsRouter.patch(
  "/approve/:id",
  modificationsController.approveModification
);
modificationsRouter.patch(
  "/revert/:id",
  modificationsController.revertModification
);

module.exports = modificationsRouter;
