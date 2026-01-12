/***************************************************
 * cronTasks.js
 * -----------------------------------------------
 * This file:
 * 1. Schedules a recurring job (e.g., every 5 mins)
 * 2. Finds all invoices with `status: "pending"`
 * 3. If invoice is older than 24 hours, mark as "failed"
 * 4. Otherwise, verifies each invoice with Paystack or Flutterwave
 * 5. Updates subscriptions & sends emails upon success
 ***************************************************/

const Subscription = require("../models/subscriptionModel");
const mongoose = require("mongoose");
const ChargeAuthorizationModel = require("../models/chargeAuthorization");
const User = require("../models/user-model");
const Invoice = require("../models/InvoiceModel");
const mailer = require("../Emails/EmailController");
const HttpError = require("../models/error-model");
const axios = require("axios");
const { generateTransactionReference } = require("../Utils/Functions");

const {
  formatNumberWithCommas,
  generateInvoiceNumber,
  formatNairaKobo,
  formatNaira,
} = require("../Utils/Functions");
const { sendSubscriptionMail } = require("../Emails/mail-service");
const { VerifyPaystackPayment } = require("../Utils/paystack");
const {
  VerifyFlutterwavePayment,
  initiateFlutterwavePayment,
  initiatePaystackPayment,
} = require("../Utils/flutter");
const { formatDateTime, formatDate } = require("../Utils/dateUtils");
const cron = require("node-cron");

/**
 * processPendingInvoices
 * ----------------------
 * Finds all invoices with status === 'pending'
 * and attempts to verify their payment status
 * with the appropriate payment gateway.
 */
async function processPendingInvoices() {
  try {
    // 1. Query all pending invoices
    const pendingInvoices = await Invoice.find({ status: "pending" });

    for (const invoice of pendingInvoices) {
      // Check if invoice is older than 24 hours
      // "createdAt" is automatically added by `timestamps: true` in your schema
      const createdAt = invoice.createdAt; // Date object
      const now = new Date();
      const hoursElapsed = (now - createdAt) / (1000 * 60 * 60);

      if (hoursElapsed >= 24) {
        // If it's older than 24 hours and still pending => mark as "failed"
        invoice.status = "failed";
        await invoice.save();
        console.log(
          `Invoice ${invoice._id} has been marked as "failed" (older than 24 hours).`
        );
        continue; // Skip verification for this invoice
      }

      // 2. Determine the payment gateway
      const paymentGateway = invoice.paymentgateway?.toLowerCase(); // e.g. "paystack" or "flutterwave"
      let paymentDetails = null;

      if (!paymentGateway) {
        console.warn(`No payment gateway specified for invoice: ${invoice._id}`);
        continue;
      }

      /****************************************
       * 3. Attempt to verify the payment
       ****************************************/
      if (paymentGateway === "paystack") {
        // The invoice contains `trxref` which should match Paystack's reference
        try {
          const paystackVerification = await axios.get(
            `https://api.paystack.co/transaction/verify/${invoice.trxref}`,
            {
              headers: {
                Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
              },
            }
          );
          paymentDetails = paystackVerification.data.data;
        } catch (err) {
          console.error(
            `Paystack verification error for invoice ${invoice._id}:`,
            err.message
          );
          continue; // Move on to the next invoice
        }
      } else if (paymentGateway === "flutterwave") {
        try {
          // For Flutterwave, you typically need the transaction_id or reference
          // In your code, you used `VerifyFlutterwavePayment(invoice.trxref)`
          const flutterwaveVerification = await VerifyFlutterwavePayment(
            invoice.trxref
          );
          paymentDetails = flutterwaveVerification?.data;
        } catch (err) {
          console.error(
            `Flutterwave verification error for invoice ${invoice._id}:`,
            err.message
          );
          continue; // Move on to the next invoice
        }
      } else {
        console.warn(
          `Unknown payment gateway '${paymentGateway}' for invoice: ${invoice._id}`
        );
        continue;
      }

      /****************************************
       * 4. Check if payment was successful
       ****************************************/
      if (
        paymentDetails?.status === "success" ||
        paymentDetails?.status === "successful"
      ) {
        try {
          // 4.1 Retrieve the associated subscription
          const subscription = await Subscription.findById(invoice.subscription).populate("user");
          if (!subscription) {
            console.warn(`Subscription not found for invoice: ${invoice._id}`);
            continue;
          }

          // 4.2 Mark invoice as success and store transaction ID
          invoice.status = "success";
          invoice.transactionid = paymentDetails.id || paymentDetails.transaction_id;

          // 4.3 Distinguish between "new subscription" or "subscription update"
          const invoiceTitle = invoice.title?.toLowerCase();

          if (invoiceTitle === "subscription update") {
            /****************************************
             * Subscription Update Logic
             ****************************************/
            subscription.totalamount =
              Number(subscription.totalamount) + Number(invoice.total);
            subscription.maxextraguards =
              Number(subscription.maxextraguards) + Number(invoice.extraguards);
            subscription.maxbeats =
              Number(subscription.maxbeats) + Number(invoice.maxbeats);

            // Save invoice & subscription
            await subscription.save();
            await invoice.save();

            // (Optional) Save charge authorization if needed
            if (paymentGateway === "paystack") {
              const chargeAuthorization = new ChargeAuthorizationModel({
                type: paymentGateway,
                authorization: paymentDetails.authorization,
              });
              subscription.charge = chargeAuthorization._id;
              await chargeAuthorization.save();
              await subscription.save();
            } else if (paymentGateway === "flutterwave") {
              const chargeAuthorization = new ChargeAuthorizationModel({
                type: paymentGateway,
                authorization: paymentDetails,
              });
              subscription.charge = chargeAuthorization._id;
              await chargeAuthorization.save();
              await subscription.save();
            }

            // Send subscription update email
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
          } else {
            /****************************************
             * New or Onboarding Subscription Logic
             ****************************************/
            // Link subscription to the user (if not already linked)
            await User.findByIdAndUpdate(
              invoice.user,
              { $push: { subscriptions: subscription._id } },
              { new: true, useFindAndModify: false }
            );

            // Mark subscription as complete
            subscription.paymentstatus = "complete";

            // (Optional) Store the authorization info
            if (paymentGateway === "paystack") {
              const chargeAuthorization = new ChargeAuthorizationModel({
                type: paymentGateway,
                authorization: paymentDetails.authorization,
              });
              subscription.charge = chargeAuthorization._id;
              await chargeAuthorization.save();
              invoice.transactionid = paymentDetails.id;
            } else if (paymentGateway === "flutterwave") {
              const chargeAuthorization = new ChargeAuthorizationModel({
                type: paymentGateway,
                authorization: paymentDetails,
              });
              subscription.charge = chargeAuthorization._id;
              await chargeAuthorization.save();
              invoice.transactionid = paymentDetails.id;
            }

            // Save changes
            await subscription.save();
            await invoice.save();

            // Send "New Subscription" email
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

          console.log(`Invoice ${invoice._id} marked as paid successfully.`);
        } catch (err) {
          console.error(`Error updating invoice/subscription for ${invoice._id}:`, err.message);
        }
      } else {
        // Payment is not successful yet; we leave it as "pending" unless it hits 24 hours (handled above).
        console.log(
          `Payment not successful for invoice ${invoice._id}. Current status: ${paymentDetails?.status}`
        );
      }
    }
  } catch (error) {
    console.error("Error processing pending invoices:", error);
  }
}

/****************************************
 * Schedule the cron job
 * --------------------------------------
 * This cron job runs every 1 minute (for demo).
 * In production, you might want to run it every 5 minutes or 15 minutes.
 ****************************************/
cron.schedule("*/1 * * * *", async () => {
  console.log("Running Payment Verification Cron Job...");
  await processPendingInvoices();
});

module.exports = {
  processPendingInvoices,
};
