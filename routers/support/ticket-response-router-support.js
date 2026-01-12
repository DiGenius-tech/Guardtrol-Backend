const express = require("express");

const TicketResponseController_Support = require("../../controllers/support/ticket-response-controller-support");
const SupportAuth = require("../../middleware/support/support-auth");

const ticketResponseRouter_Support = express.Router();
ticketResponseRouter_Support.use(SupportAuth);

ticketResponseRouter_Support.post(
  "/",
  TicketResponseController_Support.sendTicketResponse
);

ticketResponseRouter_Support.delete(
  "/:ticketResponseId",
  TicketResponseController_Support.deleteResponse
);

ticketResponseRouter_Support.put(
  "/:ticketId",
  TicketResponseController_Support.updateTicketResponse
);

ticketResponseRouter_Support.get(
  "/:ticketId",
  TicketResponseController_Support.fetchTicketResponse
);
module.exports = ticketResponseRouter_Support;
