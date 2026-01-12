const { sendNotificationMail } = require("../../Emails/mail-service");
const Support = require("../../models/support-model");
const TicketModel = require("../../models/ticketModel");
const { generateTicketNumber } = require("../../Utils/Functions");

exports.createTicket = async (req, res) => {
  try {
    const { category, subject, description } = req.body;
    const tkNumber = generateTicketNumber();

    const ticket = await TicketModel.create({
      category,
      description: description,
      subject: subject,
      author: req.user.id,
      ticketNumber: tkNumber,
    });

    console.log(ticket);
    return res.json({ status: "success", data: ticket });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.assignTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { assignTo } = req.body;

    await TicketModel.findByIdAndUpdate(ticketId, {
      assignedTo: assignTo,
    });

    const ticketData = await TicketModel.findById(ticketId);
    const supportUser = await Support.findById(assignTo);

    await sendNotificationMail({
      email: userData.email,
      name: `${userData.name}`,
      title: `New Ticket Update: Your ticket (${
        ticketData?.subject || ""
      }) has an update.`,
      header: `New Ticket Update: Your ticket (${
        ticketData?.subject || ""
      }) has an update.`,
      subject: `Your ticket has been assigned to ${supportUser.name}.`,
      message2: `Your ticket has been assigned to  ${supportUser.name}.`,
    });

    return res.json({ status: "success", data: ticketData });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchMyTickets = async (req, res) => {
  try {
    const { user } = req;

    const hasResolveTicket = user.permissions.all.includes("ResolveTicket");

    if (hasResolveTicket) {
      const tickets = await TicketModel.find({ assignedTo: user.id })
        .populate("author")
        .populate("assignedTo")
        .populate("category");

      return res.json({ status: "success", data: tickets });
    } else {
      const tickets = await TicketModel.find({ author: user.id })
        .populate("author")
        .populate("assignedTo")
        .populate("category");

      return res.json({ status: "success", data: tickets });
    }
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};

exports.fetchTickets = async (req, res, next) => {
  try {
    const { organization, page = 1, limit = 10, search } = req.query;

    const matchConditions = {};
    if (organization) {
      matchConditions.user = organization;
    }
    if (req.user.role !== "superadmin") {
      matchConditions.$or = [
        { assignedTo: req.user._id },
        { assignedTo: undefined },
        { assignedTo: null },
      ];
    }
    if (search) {
      if (matchConditions?.$or) {
        const searchRegex = new RegExp(search, "i"); // 'i' for case-insensitive
        matchConditions.$or = [
          ...matchConditions.$or,
          { subject: searchRegex },
          { ticketNumber: searchRegex },
        ];
      } else {
        const searchRegex = new RegExp(search, "i"); // 'i' for case-insensitive
        matchConditions.$or = [
          { subject: searchRegex },
          { ticketNumber: searchRegex },
        ];
      }
    }

    let tickets;

    tickets = await TicketModel.find(matchConditions)
      .sort({ updatedAt: -1 })

      .populate("author")
      .populate("category")
      .populate("assignedTo")
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const totalTickets = await TicketModel.countDocuments(matchConditions);

    if (!tickets) {
      throw new NotFoundError("No Tickets");
    }

    return res.json({
      data: tickets,
      total: totalTickets,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    return next(error);
  }
};

exports.fetchTicket = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    let ticket;
    ticket = await TicketModel.findById(ticketId)
      .populate("author")
      .populate("category")
      .populate("assignedTo");

    if (!ticket) {
      throw new NotFoundError("Invalid Ticket");
    }

    return res.json(ticket);
  } catch (error) {
    return next(error);
  }
};

exports.deleteTickets = async (req, res) => {
  try {
    const { ticketId } = req.params;
    await TicketModel.findByIdAndDelete(ticketId);
    const tickets = await TicketModel.find();

    return res.json({ status: "success", data: tickets });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
};
