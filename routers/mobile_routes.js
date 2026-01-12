const express = require("express");
const Auth = require("../middleware/auth");
const MobileController = require("../controllers/mobileController");
const PanicController = require("../controllers/panicController");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const storagePointImage = multer.diskStorage({
  destination: (req, file, cb) => {
    const beatId = req.params.beatid;
    const uploadPath = path.join("uploads/beats", beatId, "points");

    fs.mkdir(uploadPath, { recursive: true }, (err) => {
      if (err) {
        return cb(err);
      }
      cb(null, uploadPath);
    });
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);
    const basename = path.basename(file.originalname, extension);
    cb(null, `${basename}-${Date.now()}${extension}`);
  },
});

const uploadPointImage = multer({ storage: storagePointImage });

const storageClockOutMessage = multer.diskStorage({
  destination: (req, file, cb) => {
    const beatId = req.body.beat;
    const uploadPath = path.join("uploads/beats", beatId, "clockoutmessage");

    fs.mkdir(uploadPath, { recursive: true }, (err) => {
      if (err) {
        return cb(err);
      }
      cb(null, uploadPath);
    });
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);
    const basename = path.basename(file.originalname, extension);
    cb(null, `${basename}-${Date.now()}${extension}`);
  },
});

const uploadClockOutMessage = multer({ storage: storageClockOutMessage });

router.get("/checkupdate/:architecture", MobileController.CheckForUpdate);

router.get("/connection", MobileController.Connection);

router.use(Auth);
// router.post("/addbeats/:userid", BeatController.AddBeats);
// router.post("/addbeat", BeatController.AddBeat);

// router.patch("/editbeat/:userid", BeatController.EditBeat);

router.get("/getguards/:beatid", MobileController.GetGuards);
router.get("/getpoints/:beatid", MobileController.GetPoints);
router.get("/getpatrols/:beatid", MobileController.GetPatrols);

// router.delete(
//   "/deletguardsassigned/:userid",
//   BeatController.DeleteGuardsAssigned
// );
// router.delete("/deletebeat", BeatController.DeleteBeat);

///////////////////////////
///// Point Routes ////////
///////////////////////////
router.post(
  "/point/:beatid",
  uploadPointImage.single("image"),
  MobileController.CreatePoint
);
router.delete("/point/:pointId", MobileController.DeletePoint);
router.patch("/point/:pointId", MobileController.UpdatePoint);

///////////////////////////
///// Patrol Routes ////////
///////////////////////////
router.post("/patrol/:beatId", MobileController.CreatePatrol);
router.delete("/patrol/:patrolId", MobileController.DeletePatrol);
router.post("/panic/:beatId", PanicController.sendAlert);
router.patch("/patrol/:patrolId", MobileController.UpdatePatrol);

router.post("/createpatrolinstance", MobileController.StartPatrol);
router.post("/updatepatrolinstance", MobileController.CompletePatrol);
router.post("/interruptpatrolinstance", MobileController.InterruptPatrol);
router.post("/abandonpatrolinstance", MobileController.AbandonPatrol);
router.post(
  "/deleteinstance/:instancekey",
  MobileController.DeletePatrolInstance
);
router.post(
  "/patrol/instance/upload-patrols",
  MobileController.UploadPatrolRecords
);

//////////////////////////////
///// Break Routes ////////
//////////////////////////////
router.get("/break/:beatid", MobileController.GetBreaks);

// Create a new break
router.post("/break/:beatId", MobileController.CreateBreak);

// Update a break
router.patch("/break/:breakId", MobileController.UpdateBreak);

// Delete a break
router.delete("/break/:breakId", MobileController.DeleteBreak);

//////////////////////////////
///// ClockLog Routes ////////
//////////////////////////////

router.post("/clockin", MobileController.ClockIn);
router.post(
  "/clockout",
  uploadClockOutMessage.single("audio"),
  MobileController.ClockOut
);

router.post("/takebreak", MobileController.TakeBreak);
router.post("/offbreak", MobileController.OffBreak);

///////////////////////////
///// Beat Routes ////////
///////////////////////////

router.get("/getbeat/:beatId", MobileController.GetBeat);
router.get(
  "/getsub/:organizationId",
  MobileController.getCurrentSubscriptionForUser
);
router.get("/deactivatebeat/:beatId", MobileController.deActivateBeat);
router.get("/beathasupdate/:beatId", MobileController.getBeatHasUpdate);
router.get(
  "/beathasbypassrequest/:beatId",
  MobileController.getBeatHasBypassRequest
);
module.exports = router;
