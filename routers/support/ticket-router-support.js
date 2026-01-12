const express = require("express");

const TicketController_Support = require("../../controllers/support/ticket-controller-support");
const SupportAuth = require("../../middleware/support/support-auth");

const ticketRouter_Support = express.Router();
ticketRouter_Support.use(SupportAuth);

ticketRouter_Support.post("/", TicketController_Support.createTicket);

ticketRouter_Support.delete(
  "/:ticketId",
  TicketController_Support.deleteTickets
);
ticketRouter_Support.get("/:ticketId", TicketController_Support.fetchTicket);

ticketRouter_Support.put("/:ticketId", TicketController_Support.deleteTickets);

ticketRouter_Support.patch(
  "/assign/:ticketId",
  TicketController_Support.assignTicket
);

ticketRouter_Support.get("/", TicketController_Support.fetchTickets);
ticketRouter_Support.get("/my", TicketController_Support.fetchMyTickets);

module.exports = ticketRouter_Support;
