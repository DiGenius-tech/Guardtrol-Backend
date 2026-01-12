const { Router } = require("express");
const {
  Update__USER__PERSONAL__INFO__POST,
  Update__USER__PERSONAL__IMAGE__PUT,
} = require("../controllers/settingsController");
const auth = require("../middleware/auth");
const { v4: uuidv4 } = require("uuid");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, "uploads/users/profiles/");
//   },
//   filename: (req, file, cb) => {
//     const uniqueSuffix = `${Date.now()}-${uuidv4()}`;
//     cb(null, `${uniqueSuffix}${"." + file.mimetype.split("/")[1]}`);
//   },
// });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(
      __dirname,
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
const settingsRouter = Router();

settingsRouter.use(auth);
settingsRouter.put("/personal-information", Update__USER__PERSONAL__INFO__POST);

settingsRouter.put(
  "/personal-image",
  upload.single("profile"),
  Update__USER__PERSONAL__IMAGE__PUT
);

module.exports = { settingsRouter };
