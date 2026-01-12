const express = require("express");

const TicketResponseController = require("../controllers/ticketResponseController");
const Auth = require("../middleware/auth");

const ticketResponseRouter = express.Router();
ticketResponseRouter.use(Auth);

ticketResponseRouter.post("/", TicketResponseController.sendTicketResponse);

ticketResponseRouter.delete(
  "/:ticketResponseId",
  TicketResponseController.deleteResponse
);

ticketResponseRouter.put(
  "/:ticketId",
  TicketResponseController.updateTicketResponse
);

ticketResponseRouter.get(
  "/:ticketId",
  TicketResponseController.fetchTicketResponse
);
module.exports = ticketResponseRouter;
