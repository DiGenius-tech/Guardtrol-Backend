const TicketResponseModel = require("../../models/ticketResponseModel");
const TicketModel = require("../../models/ticketModel");
const { notifyUser } = require("../../services/socket");
const User = require("../../models/user-model");
const { sendNotificationMail } = require("../../Emails/mail-service");
const Support = require("../../models/support-model");

exports.sendTicketResponse = async (req, res) => {
  try {
    const { ticket, message, status } = req.body;
    const ticketData = await TicketModel.findById(ticket);

    const ticketResponse = await TicketResponseModel.create({
      ticket: ticket,
      message,
      author: req.user._id,
      authorModel: "Support",
    });

    ticketData.responses.push(ticketResponse._id);
    if (status) {
      ticketData.status = status;
      ticketData.assignedTo = req.user._id;
    }

    const userData = await User.findById(ticketData.author);
    const authorData = await Support.findById(ticketResponse.author);

    await sendNotificationMail({
      email: userData.email,
      name: `${userData.name}`,
      title: `New Ticket Update: Your ticket (${
        ticketData?.subject || ""
      }) has an update.`,
      header: `New Ticket Update: Your ticket (${
        ticketData?.subject || ""
      }) has an update.`,
      subject: `A new response has been provided on your ticket`,
      message1: `Author: ${authorData?.name}`,
      message2: `Ticket status: ${ticketData?.status}`,
      message3: `Response: ${ticketResponse?.message}`,
    });

    notifyUser(
      `organization-${ticketData.author}`,
      `new-ticket-response`,
      ticketResponse
    );

    await ticketData.save();
    return res.json({ status: "success", data: ticketResponse });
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

      .populate("category")
      .populate({
        path: "author",
        select: "name email",
      })
      .sort({ updatedAt: -1 })
      .exec();

    return res.json({ status: "success", data: tickets });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchTicketResponse = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const tickets = await TicketResponseModel.find({
      ticket: ticketId,
    })
      .populate({
        path: "author",
        select: "name email",
      })
      .exec();

    return res.json({ status: "success", data: tickets });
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
