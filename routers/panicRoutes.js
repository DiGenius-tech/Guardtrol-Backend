const express = require("express");

const PanicController = require("../controllers/panicController");
const Auth = require("../middleware/auth");
const PanicRoutes = express.Router();
PanicRoutes.use(Auth);

PanicRoutes.post("/:beatId", PanicController.sendAlert);

module.exports = PanicRoutes;
