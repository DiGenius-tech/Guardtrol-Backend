const express = require("express");
const Auth = require("../middleware/auth");
const BeatController = require("../controllers/BeatController");

const router = express.Router();

router.use(Auth);
router.post("/addbeats/:organizationId", BeatController.AddBeats);
router.post("/addbeat/:organizationId", BeatController.AddBeat);

router.patch("/editbeat/:organizationId", BeatController.EditBeat);

router.get("/getbeats/:organizationId", BeatController.GetBeats);

router.delete(
  "/deletguardsassigned/:organizationId",
  BeatController.DeleteGuardsAssigned
);
router.delete("/deletebeat/:organizationId", BeatController.DeleteBeat);

module.exports = router;
