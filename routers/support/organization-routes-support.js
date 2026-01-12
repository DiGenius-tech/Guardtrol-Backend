const express = require("express");
const SupportAuth = require("../../middleware/support/support-auth");
const organizationUsersController_Support = require("../../controllers/support/organization-controller-support");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(
      __dirname,
      "..",
      "..",
      "uploads",
      "users",
      "profiles"
    );
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
    cb(null, `${uniqueSuffix}${"." + file.mimetype.split("/")[1]}`);
  },
});

const upload = multer({ storage: storage });
const organizationRoutes_SUPPORT = express.Router();

organizationRoutes_SUPPORT.use(SupportAuth);

organizationRoutes_SUPPORT.post(
  "/",
  organizationUsersController_Support.AddOrganization
);

organizationRoutes_SUPPORT.patch(
  "/:organizationId",
  upload.single("profile"),
  organizationUsersController_Support.EditOrganization
);
organizationRoutes_SUPPORT.patch(
  "/reset-password/:organizationId",
  upload.single("profile"),
  organizationUsersController_Support.ResetOrganizationPassword
);
organizationRoutes_SUPPORT.patch(
  "/status/:organizationId",
  organizationUsersController_Support.toggleOrganizationStatus
);

organizationRoutes_SUPPORT.get(
  "/:organizationId",
  organizationUsersController_Support.GetOrganizationById
);

organizationRoutes_SUPPORT.get(
  "/",
  organizationUsersController_Support.GetOrganizations
);

organizationRoutes_SUPPORT.delete(
  "/:organizationId/:userid",
  organizationUsersController_Support.DeleteOrganization
);

module.exports = organizationRoutes_SUPPORT;
