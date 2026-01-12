const express = require("express");

const TicketController = require("../controllers/ticketController");
const Auth = require("../middleware/auth");

const ticketRouter = express.Router();
ticketRouter.use(Auth);

ticketRouter.post("/:organizationId", TicketController.createTicket);

ticketRouter.delete("/:ticketId", TicketController.deleteTickets);

ticketRouter.put("/:ticketId", TicketController.deleteTickets);

ticketRouter.get("/:organizationId", TicketController.fetchTickets);
ticketRouter.get("/ticket/:ticketId", TicketController.fetchTicket);
ticketRouter.get("/my", TicketController.fetchMyTickets);
module.exports = ticketRouter;
