const express = require("express");

const TicketCategoriesController_Support = require("../../controllers/support/ticket-categories-controller-support");
const SupportAuth = require("../../middleware/support/support-auth");

const ticketCategoriesRouter_Support = express.Router();
ticketCategoriesRouter_Support.use(SupportAuth);

ticketCategoriesRouter_Support.post(
  "/",
  TicketCategoriesController_Support.createTickets
);
ticketCategoriesRouter_Support.delete(
  "/:faqCategoryId",
  TicketCategoriesController_Support.deleteTicketCategory
);
ticketCategoriesRouter_Support.put(
  "/:faqCategoryId",
  TicketCategoriesController_Support.updateTicket
);

ticketCategoriesRouter_Support.get(
  "/",
  TicketCategoriesController_Support.fetchTicketCategories
);
module.exports = ticketCategoriesRouter_Support;
