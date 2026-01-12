const mongoose = require("mongoose");
const UserModel = require("../models/user-model");
const BeatModel = require("../models/BeatModel");
const BreakLogModel = require("../models/BreakLogModel");
const ClockLogModel = require("../models/ClockLog-Model");
const GuardModel = require("../models/GuardModel");
const InvoiceModel = require("../models/InvoiceModel");
const ShiftModel = require("../models/ShiftModel");
const LogModel = require("../models/log-model");
const ModificationModel = require("../models/modificationModel");
const PatrolInstanceModel = require("../models/patrolInstanceModel");
const PatrolModel = require("../models/patrolModel");
const PointModel = require("../models/pointModel");
const RoleModel = require("../models/roleModel");
const SubscriptionModel = require("../models/subscriptionModel");
const TicketModel = require("../models/ticketModel");
const TicketResponseModel = require("../models/ticketResponseModel");
const { ObjectId } = require("mongodb");
const bcrypt = require("bcryptjs");
const {
  formatDateTime,
  formatDate,
  formatTime,
} = require("../Utils/dateUtils");
const {
  sendWhatsAppMessageEnd,
  sendWhatsAppMessageStart,
} = require("../services/twilio-services");
const User = require("../models/user-model");
const Support = require("../models/support-model");
const Invoice = require("../models/InvoiceModel");
const Subscription = require("../models/subscriptionModel");
const { VerifyPaystackPayment } = require("../Utils/paystack");
const { VerifyFlutterwavePayment } = require("../Utils/flutter");
const { formatNairaKobo, formatNaira } = require("../Utils/Functions");

const weeklyConditions = {
  $or: [
    { notificationFrequency: "weekly" },
    { notificationFrequency: { $exists: false } }, // Covers both null and undefined
  ],
};

exports.cleanupDatabase = async (req, res) => {
  const { organizationId } = req.body;

  if (!organizationId) {
    return res
      .status(400)
      .json({ message: "User ID and Organization ID are required." });
  }

  const organizationObjectId = new ObjectId(`${organizationId}`);

  try {
    const modelsToClean = [
      UserModel,
      BeatModel,
      BreakLogModel,
      ClockLogModel,
      GuardModel,
      InvoiceModel,
      ShiftModel,
      LogModel,
      ModificationModel,
      PatrolInstanceModel,
      PatrolModel,
      PointModel,
      RoleModel,
      SubscriptionModel,
      TicketModel,
      TicketResponseModel,
    ];

    // Iterate over each model and delete documents that do not belong to the specified userId or organizationId
    for (const model of modelsToClean) {
      await model.deleteMany({
        $nor: [
          { user: organizationObjectId },
          { organization: organizationObjectId },
        ],
      });
    }

    res.status(200).json({ message: "Cleanup successful." });
  } catch (error) {
    res.status(500).json({
      message: "An error occurred during cleanup.",
      error: error.message,
    });
  }
};

exports.toggleNotifications = async (req, res) => {
  try {
    await sendWhatsAppMessageStart(weeklyConditions);
    await sendWhatsAppMessageEnd(weeklyConditions);
    res.status(200).json({ message: "Sent successful." });
  } catch (error) {
    res.status(500).json({
      message: "An error occurred during cleanup.",
      error: error.message,
    });
  }
};

exports.modifyModels = async (req, res) => {
  try {
    const patrolInstances = await PatrolInstanceModel.find({
      beat: new ObjectId("668573f44bde218b93afeef1"),
    });

    await PatrolInstanceModel.updateMany(
      {
        beat: new ObjectId("668573f44bde218b93afeef1"),
      },
      { user: new ObjectId("6670104dea7252b564b00022") }
    );

    const data = {
      total: await PatrolInstanceModel.countDocuments({
        beat: new ObjectId("668573f44bde218b93afeef1"),
      }),
      "patrol-instances": patrolInstances,
    };
    res.send(data);
  } catch (error) {
    res.status(500).json({
      message: "An error occurred during cleanup.",
      error: error.message,
    });
  }
};

exports.modifyPatrolModels = async (req, res) => {
  try {
    // Find all patrol instances
    const patrolInstances = await PatrolInstanceModel.find({});

    // Loop through each patrol instance to update 'starttime' and 'endtime' fields
    for (const patrol of patrolInstances) {
      const updates = {};

      // Convert 'starttime' to ISO string if it's a valid date
      if (patrol.starttime) {
        const starttimeDate = new Date(patrol.starttime);
        if (!isNaN(starttimeDate)) {
          updates.starttime = starttimeDate.toISOString();
        }
      }

      // Convert 'endtime' to ISO string if it's a valid date
      if (patrol.endtime) {
        const endtimeDate = new Date(patrol.endtime);
        if (!isNaN(endtimeDate)) {
          updates.endtime = endtimeDate.toISOString();
        }
      }

      // Update the patrol instance if there are any changes to 'starttime' or 'endtime'
      if (Object.keys(updates).length > 0) {
        await PatrolInstanceModel.updateOne(
          { _id: patrol._id },
          { $set: updates }
        );
      }
    }

    // Send success response
    res.json({
      message: "All patrol instances have been updated successfully.",
    });
  } catch (error) {
    // Handle errors
    res.status(500).json({
      message: "An error occurred during cleanup.",
      error: error.message,
    });
  }
};

exports.modifyaddHappendAt = async (req, res) => {
  try {
    const clogs = await ClockLogModel.find({
      $or: [
        { happendAt: { $exists: false } }, // Covers both null and undefined
      ],
    });
    const logs = await LogModel.find({
      $or: [
        { happendAt: { $exists: false } }, // Covers both null and undefined
      ],
    });
    const breakLogs = await BreakLogModel.find({
      $or: [
        { happendAt: { $exists: false } }, // Covers both null and undefined
      ],
    });

    const clogsRes = clogs.map(async (Cl) => {
      Cl.happendAt = Cl.createdAt;
      await Cl.save();
    });

    const logsRes = logs.map(async (lg) => {
      lg.happendAt = lg.createdAt;
      await lg.save();
    });

    const breakLogRes = breakLogs.map(async (bkLg) => {
      bkLg.happendAt = bkLg.createdAt;
      await bkLg.save();
    });

    await Promise.all(clogsRes);
    await Promise.all(breakLogRes);
    await Promise.all(logsRes);

    res.send("Done");
  } catch (error) {
    res.status(500).json({
      message: "An error occurred during cleanup.",
      error: error.message,
    });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const hashedPassword = await bcrypt.hash("awTSSlgMXqVfCSe", 12);
    const hashedPassword1 = await bcrypt.hash("y22qTInjDGNyUqw", 12);

    await User.findByIdAndUpdate("66b6242faf2926c50a283e65", {
      password: hashedPassword,
    });

    await Support.findByIdAndUpdate("66d6df79e834bbee71ae1420", {
      password: hashedPassword1,
    });

    res.send("Done");
  } catch (error) {
    res.status(500).json({
      message: "An error occurred during cleanup.",
      error: error.message,
    });
  }
};

exports.fixUndefinedLogs = async () => {
  try {
    // Find all logs with "undefined" in the message
    const logsToFix = await LogModel.find({
      message: { $regex: "undefined", $options: "i" },
    });

    // Loop through each log and update the message
    for (let log of logsToFix) {
      console.log(logsToFix);
      const { guard, beat, happendAt, createdAt } = log;

      // Fetch necessary details (guardData and beatData) based on the existing data in the log
      const guardData = await GuardModel.findById(guard);
      const beatData = await BeatModel.findById(beat);

      // Ensure that the necessary data exists before updating the message
      const updatedMessage = `${guardData?.name || "Unknown Guard"} clocked ${
        log.bypass === "true" || log.bypass === true
          ? "out (Bypass) at Beat"
          : "out of Beat"
      } "${beatData?.name || "Unknown Beat"}" ${
        happendAt
          ? `on ${formatDate(happendAt)} at ${formatTime(happendAt)}`
          : `on ${formatDate(createdAt)} at ${formatTime(createdAt)}`
      }`;

      // Update the log with the corrected message
      await LogModel.updateOne(
        { _id: log._id },
        {
          $set: {
            message: updatedMessage,
          },
        }
      );
    }

    res.send({ message: "Logs with 'undefined' fixed successfully." });
  } catch (error) {
    console.error("Error fixing undefined logs: ", error);
  }
};

exports.fixGuards = async (req, res) => {
  try {
    // Find all logs with "undefined" in the message
    const guardToFix = await GuardModel.find({
      status: "off-duty",
    });

    // Loop through each log and update the message
    for (let guard of guardToFix) {
      // Fetch necessary details (guardData and beatData) based on the existing data in the log
      await GuardModel.updateOne(
        { _id: guard._id },
        {
          $set: {
            status: "off duty",
          },
        }
      );
    }

    res.send({ message: "Guards with 'undefined' fixed successfully." });
  } catch (error) {
    console.error("Error fixing undefined Guards: ", error);
  }
};

exports.fixInvoices = async (req, res) => {
  try {
    // Find all invoices
    const invoicesToFix = await Invoice.find({});

    // Loop through each invoice and update the fields
    for (let invoice of invoicesToFix) {
      let sub = await Subscription.findById(invoice.subscription).populate(
        "charge"
      );

      if (!sub) continue;

      let paymentReference =
        invoice.trxref ||
        invoice.transactionid ||
        sub?.trxref ||
        sub?.paymentlog?.data?.reference ||
        sub?.charge?.authorization?.tx_ref;

      let amountPaid, trxref, transactionid, verificationResponse;

      if (sub.paymentstatus === "complete" || paymentReference) {
        // Verify Paystack payment
        verificationResponse = await VerifyPaystackPayment(paymentReference);

        if (verificationResponse?.status) {
          amountPaid = formatNairaKobo(verificationResponse.data.amount);
          trxref = verificationResponse.data.reference;
          transactionid = verificationResponse.data.id;

          // console.log(invoice._id, verificationResponse);
        } else {
          let paymentId = invoice.transactionid || sub.transactionid;

          // If Paystack verification fails, try Flutterwave
          verificationResponse = await VerifyFlutterwavePayment(paymentId);
          // console.log(invoice._id, verificationResponse);

          if (verificationResponse) {
            amountPaid = formatNaira(verificationResponse.data.amount);
            trxref = verificationResponse.data.reference;
            transactionid = verificationResponse.data.id;
          }
        }
        if (!verificationResponse) {
          amountPaid = formatNaira(sub.totalamount);
          trxref = invoice.trxref;
          transactionid = invoice.transactionid;
        }
        // Construct the invoice description
        let description = `Invoice for subscription from ${
          sub.startsAt
            ? formatDate(sub.startsAt)
            : "Your subscription start date"
        } to ${formatDate(sub.expiresat)}. This includes ${
          sub.maxbeats
        } beats and ${sub.maxextraguards} guards.`;

        // Adjust description for subscription updates
        if (invoice.description.includes("subscription update")) {
          description = `Invoice for subscription from ${formatDate(
            invoice.createdAt
          )} to ${formatDate(sub.expiresat)}. This includes ${
            sub.maxbeats
          } beats and ${sub.maxextraguards} guards.`;
        }

        // console.log({
        //   maxbeats: sub.maxbeats,
        //   extraguards: sub.maxextraguards,
        //   amount: amountPaid,
        //   paymentgateway: sub.paymentgateway,
        //   // paymentLog: verificationResponse,
        //   trxref,
        //   transactionid,
        //   description: description,
        //   title: invoice.description,
        // });

        // Update the invoice
        await Invoice.findByIdAndUpdate(invoice._id, {
          maxbeats: sub.maxbeats,
          extraguards: sub.maxextraguards,
          amount: amountPaid,
          paymentgateway: sub.paymentgateway,
          paymentLog: verificationResponse,
          trxref,
          transactionid,
          description,
          title: invoice.description,
        });
      }
    }

    res.send({ message: "Invoices with 'undefined' fixed successfully." });
  } catch (error) {
    console.error("Error fixing undefined invoices: ", error);
    res.status(500).send({ error: "Error fixing invoices" });
  }
};
