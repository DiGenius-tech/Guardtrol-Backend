const express = require("express");
const Auth = require("../middleware/auth");
const GuardController = require("../controllers/GuardController");
const { v4: uuidv4 } = require("uuid");

const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/guards/profiles");
  },
  filename: (req, file, cb) => {
    const { guardId } = req.params;
    const extension = path.extname(file.originalname);
    const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
    cb(
      null,
      `${guardId} - ${uniqueSuffix}${"." + file.mimetype.split("/")[1]}`
    );
  },
});

const guarantorStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/guards/guarantor-identifications");
  },
  filename: (req, file, cb) => {
    const { guardid } = req.params;
    const extension = path.extname(file.originalname);
    const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
    cb(
      null,
      `${guardid} - ${uniqueSuffix}${"." + file.mimetype.split("/")[1]}`
    );
  },
});

const nextofkinStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/guards/next-of-kin-identifications");
  },
  filename: (req, file, cb) => {
    const { guardid } = req.params;

    const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
    cb(
      null,
      `${guardid} - ${uniqueSuffix}${"." + file.mimetype.split("/")[1]}`
    );
  },
});

const guardIdentificationStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/guards/guard-identifications");
  },
  filename: (req, file, cb) => {
    const { guardid } = req.params;

    const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
    cb(null, `${guardid}-${uniqueSuffix}${"." + file.mimetype.split("/")[1]}`);
  },
});

const upload = multer({ storage: storage });
const nextofkinupload = multer({ storage: nextofkinStorage });
const guardIdentificationUpload = multer({
  storage: guardIdentificationStorage,
});
const guarantorUpload = multer({ storage: guarantorStorage });

const router = express.Router();

router.use(Auth);
router.post("/addguards/:organizationId", GuardController.AddGuards);
router.post("/addguard/:organizationId", GuardController.AddGuard);
router.post("/assignbeat", GuardController.AssignBeat);
router.post("/unassignguard", GuardController.UnAssignGuard);

router.get("/getguards/:organizationId", GuardController.GetGuards);
router.patch("/clock-out/:organizationId", GuardController.ClockOut);
router.put(
  "/:guardId/image",
  upload.single("profile"),
  GuardController.UpdateProfileImage
);
router.get("/getguard/:guardid", GuardController.GetGuardByID);

router.delete("/deleteguard/:guardId", GuardController.DeleteGuard);

router.patch("/verify/:guardid", GuardController.Verify);
router.patch("/comment/:guardid", GuardController.AddComment);
router.patch(
  "/personalinformation/:guardid",
  GuardController.UpdatePersonalInformation
);
router.patch(
  "/identification/:guardid",
  guardIdentificationUpload.single("guardIdentificationFile"),
  GuardController.UpdateIdentification
);
router.patch(
  "/nextofkin/:guardid",
  nextofkinupload.single("nextofkinIdentificationFile"),
  GuardController.UpdateNextOfKin
);
router.patch("/banking/:guardid", GuardController.UpdateBanking);
router.patch(
  "/guarantor/:guardid",
  guarantorUpload.single("identificationFile"),
  GuardController.UpdateGuarantor
);

module.exports = router;
