const express = require("express");

const PatrolController = require("../controllers/patrolController");
const Auth = require("../middleware/auth");
const patrolRouter = express.Router();
patrolRouter.use(Auth);

patrolRouter.post("/", PatrolController.createPatrol);
patrolRouter.patch("/:patrolId", PatrolController.updatePatrol);
patrolRouter.get("/", PatrolController.getPatrolsForUser);

patrolRouter.get(
  "/get-instances/:organizationId",
  PatrolController.getPatrolInstances
);
patrolRouter.delete("/:patrolId", PatrolController.deletePatrol);

module.exports = patrolRouter;
