const TicketResponseModel = require("../models/ticketResponseModel");
const TicketModel = require("../models/ticketModel");
const { getIo, notifyUser } = require("../services/socket");

exports.sendTicketResponse = async (req, res) => {
  try {
    const { ticketId, message, status } = req.body;

    const userid = req?.userData?.userId;

    const ticket = await TicketModel.findById(ticketId);
    if (!ticket) {
      return res
        .status(404)
        .json({ status: "error", error: "Ticket not found" });
    }

    const ticketResponse = await TicketResponseModel.create({
      ticket: ticketId,
      message,
      author: userid,
      authorModel: "User",
    });

    ticket.responses.push(ticketResponse._id);

    if (status) {
      ticket.status = status;
    }

    await ticket.save();

    const io = getIo();

    // notifyUser(ticket.author, `new-ticket-response-${ticketId}`, ticket);
    // notifyUser(ticket.assignedTo, `new-ticket-response-${ticketId}`, ticket);
    notifyUser("support", `new-ticket-response`, ticket);

    // io.to.emit(`new-ticket-response-${ticketId}`, {
    //   ticketId,
    //   response: ticketResponse,
    // });

    return res.json({ status: "success", data: ticket });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.updateTicketResponse = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { category, subject, description } = req.body;

    const ticket = await TicketResponseModel.findByIdAndUpdate(ticketId, {
      category,
      description,
      subject,
    });
    const tickets = await TicketResponseModel.find();
    return res.json({ status: "success", data: tickets });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchMyTicketResponse = async (req, res) => {
  try {
    const { user } = req;

    const tickets = await TicketResponseModel.find({ author: user.id })
      .populate({
        path: "author",
        select: "name email",
      })
      .populate("category");

    return res.json({ status: "success", data: tickets });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchTicketResponse = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const ticketsResponses = await TicketResponseModel.find({
      ticket: ticketId,
    })
      .populate({
        path: "author",
        select: "name email", // specify the fields you want to retrieve
      })
      .sort({ updatedAt: 1 })
      .exec();

    return res.json(ticketsResponses);
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.deleteResponse = async (req, res) => {
  try {
    const { ticketId } = req.params;
    await TicketResponse.findByIdAndDelete(ticketId);
    const tickets = await TicketResponseModel.find();

    return res.json({ status: "success", data: tickets });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
