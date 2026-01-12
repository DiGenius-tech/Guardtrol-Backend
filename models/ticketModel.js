const { default: mongoose } = require("mongoose");

const ticketSchema = new mongoose.Schema({
  subject: {
    type: String,
  },
  description: {
    type: String,
  },
  status: {
    type: String,
    default: "Pending",
  },
  ticketNumber: {
    type: String,
    default: "",
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "TicketCategories",
  },
  responses: [{ type: mongoose.Schema.Types.ObjectId, ref: "TicketResponse" }],
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Support",
  },
});

ticketSchema.set("timestamps", true);

const ticket = mongoose.model("Ticket", ticketSchema);
module.exports = ticket;
