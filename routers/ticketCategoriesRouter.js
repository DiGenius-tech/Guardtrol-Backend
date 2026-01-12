const express = require("express");

const TicketCategoriesController = require("../controllers/ticketCategoriesController");
const Auth = require("../middleware/auth");
const ticketCategoriesRouter = express.Router();
ticketCategoriesRouter.use(Auth);

ticketCategoriesRouter.get(
  "/",
  TicketCategoriesController.fetchTicketCategories
);
module.exports = ticketCategoriesRouter;
