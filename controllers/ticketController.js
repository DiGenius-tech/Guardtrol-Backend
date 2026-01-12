const { sendNotificationMail } = require("../Emails/mail-service");
const TicketModel = require("../models/ticketModel");
const User = require("../models/user-model");
const { getIo, notifyAll, notifyUser } = require("../services/socket");
const { generateTicketNumber } = require("../Utils/Functions");

exports.createTicket = async (req, res) => {
  try {
    const organizationId = req?.params?.organizationId;
    const { category, subject, description } = req.body;
    const userid = req?.userData?.userId;

    const tkNumber = generateTicketNumber();

    const ticket = await TicketModel.create({
      category,
      description: description,
      subject: subject,
      organization: organizationId,
      author: userid,
      ticketNumber: tkNumber,
    });

    const userData = await User.findById(userid);

    await sendNotificationMail({
      email: userData.email,
      name: `${userData.name}`,
      header: `New Ticket: A new ticket has been created on your account`,
      subject: `A new ticket has been created on your account`,
      message3: `Our support team will provide response swiftly.`,
    });

    notifyUser("support", `new-ticket`, ticket);

    return res.json({ status: "success", data: ticket });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.assignTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { user } = req.body;

    await TicketModel.findByIdAndUpdate(ticketId, {
      assignedTo: new ObjectId(user),
    });

    const ticket = await TicketModel.findById(ticketId);

    return res.json({ status: "success", data: ticket });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.assignTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { category, subject, description } = req.body;

    const ticket = await TicketModel.findByIdAndUpdate(ticketId, {
      category,
      description,
      subject,
    });
    const tickets = await TicketModel.find();
    return res.json({ status: "success", data: tickets });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchMyTickets = async (req, res) => {
  try {
    const organizationId = req?.params?.organizationId;

    const { page = 1, limit = 10 } = req.query;

    const matchConditions = { organization: organizationId };

    const tickets = await TicketModel.find(matchConditions)
      .populate("author")
      .populate("assignedTo")
      .populate("category")
      .sort({ updatedAt: -1 });

    const totalTickets = await TicketModel.countDocuments(matchConditions);

    return res.json({
      data: tickets,
      total: totalTickets,
      page: Number(page),
      limit: Number(limit),
    });
    return res.json(tickets);
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchTickets = async (req, res) => {
  const { organization, page = 1, limit = 10 } = req.query;
  const organizationId = req?.params?.organizationId;

  const matchConditions = {};
  matchConditions.organization = organizationId;

  try {
    let tickets;
    tickets = await TicketModel.find(matchConditions)
      .populate("author")
      .populate("category")
      .populate("responses")
      .populate("assignedTo")
      .populate({
        path: "responses",
        populate: {
          path: "author",
        },
      })
      .sort({ updatedAt: -1 });

    const totalTickets = await TicketModel.countDocuments(matchConditions);

    return res.json({
      data: tickets,
      total: totalTickets,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchTicket = async (req, res) => {
  const ticketId = req?.params?.ticketId;

  try {
    let ticket;
    ticket = await TicketModel.findById(ticketId)
      .populate("author")
      .populate("category")
      .populate("responses")
      .populate("assignedTo")
      .populate({
        path: "responses",
        populate: {
          path: "author",
          select: "name email",
        },
      });

    return res.json(ticket);
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.deleteTickets = async (req, res) => {
  try {
    const { ticketId } = req.params;
    await TicketModel.findByIdAndDelete(ticketId);
    let tickets;
    tickets = await TicketModel.find();

    const totalTickets = await TicketModel.countDocuments(matchConditions);

    return res.json({
      data: tickets,
      total: totalTickets,
      page: Number(page),
      limit: Number(limit),
    });
    return res.json({ status: "success", data: tickets });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
