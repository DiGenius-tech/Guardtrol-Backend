const mongoose = require("mongoose");

const ticketResponseSchema = new mongoose.Schema({
  message: {
    type: String,
    required: true,
  },
  ticket: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Ticket",
    required: true,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: "authorModel",
  },
  authorModel: {
    type: String,
    required: true,
    enum: ["Support", "User"],
  },
});

ticketResponseSchema.set("timestamps", true);

const TicketResponse = mongoose.model("TicketResponse", ticketResponseSchema);

module.exports = TicketResponse;
