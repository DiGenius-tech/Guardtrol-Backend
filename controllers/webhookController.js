const mailer = require("../Emails/EmailController");
const { formatNumberWithCommas } = require("../Utils/Functions");
const express = require("express");
const Subscription = require("../models/subscriptionModel"); // Your subscription model
const Invoice = require("../models/InvoiceModel"); // Your invoice model
const { sendNotificationMail } = require("../Emails/mail-service");
const User = require("../models/user-model");
const HttpError = require("../models/error-model");

exports.HandlePaystackWebHook = async (req, res) => {
  const event = req.body;
  console.log(`Paystack Webhook Event: ${event.event}`);

  try {
    // Handle event based on type
    switch (event.event) {
      case "charge.success":
        await handleChargeSuccess(event.data);
        break;
      case "invoice.update":
        await handleInvoiceUpdate(event.data);
        break;
      case "invoice.failed":
        await handleInvoiceFailed(event.data);
        break;
      default:
        console.log(`Unhandled event type: ${event.event}`);
        break;
    }

    // Respond with 200 to acknowledge receipt of the event
    res.status(200).json({ status: "success" });
  } catch (error) {
    console.error("Error handling Paystack webhook event:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
};

const handleChargeSuccess = async (data) => {
  console.log("Handling charge success...");
  try {
    const paymentDetails = data;

    const invoice = await Invoice.findOne({
      trxref: paymentDetails.reference || paymentDetails.tx_ref,
    });
    console.log(invoice);
    if (invoice) {
      if (invoice.title.toLowerCase() === "subscription update") {
        invoice.status = "success";
        invoice.transactionid =
          paymentDetails.id || paymentDetails.transaction_id;

        const subscription = await Subscription.findById(
          invoice.subscription
        ).populate("user");

        console.log(Number(subscription.totalamount), Number(invoice.total));
        console.log(Number(subscription.totalamount) + Number(invoice.total));

        subscription.totalamount =
          Number(subscription.totalamount) + Number(invoice.total);
        subscription.maxextraguards =
          Number(subscription.maxextraguards) + Number(invoice.extraguards);
        subscription.maxbeats =
          Number(subscription.maxbeats) + Number(invoice.maxbeats);

        await subscription.save();
        await invoice.save();

        await mailer.sendSubcriptionUpdateMail({
          name: subscription.user.name,
          subject: "Subscription Updated",
          email: subscription.user.email,
          plan: subscription.plan,
          date: subscription.createdAt.toLocaleDateString(),
          title: "Subscription Update Successful",
          beats: subscription.maxbeats,
          maxextraguards: subscription.maxextraguards,
          amount: `₦${formatNumberWithCommas(subscription.totalamount)}`,
        });
      } else if (
        invoice?.title?.toLowerCase() === "new subscription" ||
        "onboarding subscription"
      ) {
        const subscription = await Subscription.findById(
          invoice.subscription
        ).populate("user");

        await User.findByIdAndUpdate(
          invoice.user,
          {
            $push: {
              subscriptions: subscription._id,
            },
          },
          { new: true, useFindAndModify: false }
        );
        invoice.status = "success";
        subscription.paymentstatus = "complete";

        if (invoice.paymentGateway === "paystack") {
          chargeAuthorization = new ChargeAuthorizationModel({
            type: invoice.paymentGateway,
            authorization: paymentDetails.authorization,
          });
          invoice.transactionid = paymentDetails.id;
          subscription.charge = chargeAuthorization._id;
          await chargeAuthorization.save();
        } else if (invoice.paymentGateway === "flutterwave") {
          invoice.transactionid = paymentDetails.id;
          chargeAuthorization = new ChargeAuthorizationModel({
            type: invoice.paymentGateway,
            authorization: paymentDetails,
          });
          subscription.charge = chargeAuthorization._id;
          await chargeAuthorization.save();
        }

        await subscription.save();
        await invoice.save();

        await mailer.sendSubcriptionUpdateMail({
          name: subscription.user.name,
          subject: "New Guardtrol Subscription",
          email: subscription.user.email,
          plan: subscription.plan,
          date: subscription.createdAt.toLocaleDateString(),
          title: "New Guardtrol Subscription",
          beats: subscription.maxbeats,
          maxextraguards: subscription.maxextraguards,
          amount: `₦${formatNumberWithCommas(subscription.totalamount)}`,
        });
      }
    } else {
      console.log(
        "Subscription not found for reference:",
        paymentDetails.reference
      );
    }
  } catch (error) {
    console.log(error);
  }
};

// Example: Handle subscription disable
const handleSubscriptionDisable = async (data) => {
  console.log("Handling subscription disable...");
  // Handle subscription disabling logic
};

// Example: Handle subscription not renew
const handleSubscriptionNotRenew = async (data) => {
  console.log("Handling subscription not renew...");
  // Handle subscription not renew logic
};

// Example: Handle invoice update
const handleInvoiceUpdate = async (data) => {
  console.log("Handling invoice update...");
  // Handle invoice update logic
};

// Example: Handle invoice failure
const handleInvoiceFailed = async (data) => {
  console.log("Handling invoice failure...");
  // Handle invoice failure logic
};

////
////
////
////
////
////
////
////
////
////
////
////
////
////
exports.HandleFlutterWebHook = async (req, res) => {
  const event = req.body;
  console.log(event);
  try {
    switch (event.event) {
      case "charge.completed":
        await handleChargeCompleted(event);
        break;
      default:
        console.log(`Unhandled event type: ${event.event}`);
    }

    res.status(200).json({ status: "success" });
  } catch (error) {
    console.error("Error handling Flutterwave webhook:", error.response);
    res.status(500).json({ status: "error", message: error.message });
  }
};

const handleChargeCompleted = async (data) => {
  try {
    const paymentDetails = data;
    console.log("invoice:  ", invoice);
    console.log("paymentDetails:  ", paymentDetails);

    const invoice = await Invoice.findOne({
      trxref: paymentDetails.tx_ref,
    }).populate("subscription");

    if (invoice) {
      if (invoice.title.toLowerCase() === "subscription update") {
        invoice.status = "success";
        invoice.transactionid =
          paymentDetails.id || paymentDetails.transaction_id;

        const subscription = await Subscription.findById(
          invoice.subscription
        ).populate("user");

        subscription.totalamount =
          Number(subscription.totalamount) + Number(invoice.total);
        subscription.maxextraguards =
          Number(subscription.maxextraguards) + Number(invoice.extraguards);
        subscription.maxbeats =
          Number(subscription.maxbeats) + Number(invoice.maxbeats);

        await subscription.save();
        await invoice.save();

        await mailer.sendSubcriptionUpdateMail({
          name: subscription.user.name,
          subject: "Subscription Updated",
          email: subscription.user.email,
          plan: subscription.plan,
          date: subscription.createdAt.toLocaleDateString(),
          title: "Subscription Update Successful",
          beats: subscription.maxbeats,
          maxextraguards: subscription.maxextraguards,
          amount: `₦${formatNumberWithCommas(subscription.totalamount)}`,
        });
      } else if (invoice?.title?.toLowerCase() === "new subscription") {
        const subscription = await Subscription.findById(
          invoice.subscription
        ).populate("user");

        subscription.paymentstatus = "complete";
        invoice.status = "success";

        if (invoice.paymentGateway === "paystack") {
          chargeAuthorization = new ChargeAuthorizationModel({
            type: invoice.paymentGateway,
            authorization: paymentDetails.authorization,
          });
          invoice.transactionid = paymentDetails.id;
          subscription.charge = chargeAuthorization._id;
        } else if (invoice.paymentGateway === "flutterwave") {
          invoice.transactionid = paymentDetails.id;
          chargeAuthorization = new ChargeAuthorizationModel({
            type: invoice.paymentGateway,
            authorization: paymentDetails,
          });
          subscription.charge = chargeAuthorization._id;
        }

        await subscription.save();
        await invoice.save();
        await chargeAuthorization.save();

        await mailer.sendSubcriptionUpdateMail({
          name: subscription.user.name,
          subject: "New Guardtrol Subscription",
          email: subscription.user.email,
          plan: subscription.plan,
          date: subscription.createdAt.toLocaleDateString(),
          title: "New Guardtrol Subscription",
          beats: subscription.maxbeats,
          maxextraguards: subscription.maxextraguards,
          amount: `₦${formatNumberWithCommas(subscription.totalamount)}`,
        });
      }
    } else {
      console.log("Subscription not found for reference:", reference);
      return res
        .status(400)
        .json({ status: "failed", message: "Payment verification failed" });
    }
  } catch (error) {
    console.log(error);
  }
};
