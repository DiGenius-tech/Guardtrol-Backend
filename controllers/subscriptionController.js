const Subscription = require("../models/subscriptionModel");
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

const createSubscription = async (req, res, next) => {
  const organizationId = req?.params?.organizationId;
  const organizationData = await User.findById(organizationId);
  const { newSubscription } = req.body;
  try {
    const invoiceNumber = generateInvoiceNumber();

    let transactionReference = generateTransactionReference();

    let description = `Invoice for new subscription from ${formatDate(
      newSubscription.startsAt
    )} to ${formatDate(newSubscription.expiresat)}. This includes ${
      newSubscription.maxbeats
    } beats and ${newSubscription.maxextraguards} guards.`;

    const paymentUrl =
      newSubscription.paymentgateway === "flutterwave"
        ? await initiateFlutterwavePayment({
            email: organizationData.email,
            totalamount: newSubscription.totalamount,
            tx_ref: transactionReference,
            description,
            isOnboard: false,
            currency: organizationData.currency,
          })
        : await initiatePaystackPayment({
            email: organizationData.email,
            totalamount: newSubscription.totalamount,
            tx_ref: transactionReference,
            description,
            isOnboard: false,
          });

    const subscription = new Subscription({
      user: organizationId,
      maxbeats: newSubscription.maxbeats,
      maxextraguards: newSubscription.maxextraguards,
      totalamount: newSubscription.totalamount,
      startsAt: newSubscription.startsAt,
      plan: newSubscription.plan,
      trxref: transactionReference,
      expiresat: newSubscription.expiresat,
      paymentgateway: newSubscription.paymentgateway,
      paymentstatus: "pending",
    });

    const invoice = new Invoice({
      user: organizationId,
      maxbeats: newSubscription.maxbeats,
      extraguards: newSubscription.maxextraguards,
      amount: formatNaira(newSubscription.totalamount),
      total: newSubscription.totalamount,
      status: "pending",
      description,
      title: "New Subscription",
      subscription: subscription._id,
      paymentgateway: newSubscription.paymentgateway,
      invoiceNumber,
      trxref: transactionReference,
    });

    await subscription.save();
    await invoice.save();

    res.json({ paymentUrl });
  } catch (error) {
    console.error("Error creating subscription:", error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error", error });
  }
};

const createSubscriptionOld = async (req, res, next) => {
  const organizationId = req?.params?.organizationId;
  const organizationData = await User.findById(organizationId);
  const {
    maxbeats,
    maxextraguards,
    totalamount,
    plan,
    paymentgateway,
    expiresat,
    transactionid,
    transaction_id,
    reference,
    startsAt,
    transaction,
    trxref,
  } = req.body;
  try {
    let subscription;
    let verificationResponse;
    let chargeAuthorization;
    let transactionid;
    let trxref;
    let amountPaid = 0;

    const invoiceNumber = generateInvoiceNumber();

    if (paymentgateway === "paystack") {
      verificationResponse = await VerifyPaystackPayment(reference);

      if (verificationResponse.data?.status !== "success") {
        throw new HttpError("Payment Failed", 401);
      }
      trxref = verificationResponse.data.reference;
      transactionid = verificationResponse.data.id;
      amountPaid = formatNairaKobo(verificationResponse.data.amount);

      chargeAuthorization = new ChargeAuthorizationModel({
        type: paymentgateway,
        authorization: verificationResponse.data.authorization,
      });
    } else if (paymentgateway === "flutterwave") {
      verificationResponse = await VerifyFlutterwavePayment(transaction_id);
      amountPaid = formatNaira(verificationResponse.data.amount);
      trxref = verificationResponse.data.reference;
      transactionid = verificationResponse.data.id;

      chargeAuthorization = new ChargeAuthorizationModel({
        type: paymentgateway,
        authorization: verificationResponse.data,
      });
    } else {
      throw new HttpError("Unsupported payment gateway", 400);
    }

    subscription = new Subscription({
      user: organizationId,
      maxbeats,
      maxextraguards,
      charge: chargeAuthorization._id,
      totalamount,
      startsAt,
      plan,
      expiresat,
      paymentgateway,
      paymentStatus: "complete",
    });

    await subscription.save();
    await chargeAuthorization.save();

    const invoice = new Invoice({
      user: organizationId,
      maxbeats: subscription.maxbeats,
      extraguards: subscription.maxextraguards,
      amount: amountPaid,
      description: `Invoice for subscription from ${formatDate(
        subscription.startsAt
      )} to ${formatDate(subscription.expiresat)}. This includes ${
        subscription.maxbeats
      } beats and ${subscription.maxextraguards} guards.`,
      title: "New Subscription",
      paymentgateway,
      invoiceNumber,
      transactionid,
      trxref,
    });
    console.log(subscription);
    console.log(invoice);
    // const invoice = new Invoice({
    //   user: organizationId,
    //   subscription: subscription._id,
    //   description: "New subscription",
    //   transactionid: transaction_id || transaction,
    //   trxref,
    //   invoiceNumber,
    // });

    invoice.save();

    await sendSubscriptionMail({
      name: organizationData.name,
      subject: "Guardtrol Subscription Update",
      email: organizationData.email,
      plan: plan ? plan : "",
      date: formatDateTime(subscription.createdat),
      title: "Subscription Update Successful",
      beats: subscription.maxbeats,
      startsAt: formatDateTime(subscription.startsAt),
      expiresat: formatDateTime(subscription.expiresat),
      guards: subscription.maxextraguards,
      amount: `₦${formatNumberWithCommas(totalamount)}`,
    });

    res.status(200).json(subscription);

    return;
  } catch (error) {
    console.log(error);

    console.error("Error creating subscription:", error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error", error });
  }
};

const updateSubscription = async (req, res, next) => {
  const organizationId = req?.params?.organizationId;
  const organizationData = await User.findById(organizationId);
  const invoiceNumber = generateInvoiceNumber();
  const {
    _id: subscriptionId,
    maxbeats,
    maxextraguards,
    totalamount,
    totalCost,
    plan,
    // paymentRes,
    paymentgateway,
    newExtraguards,
    newBeats,
    expiresat,
  } = req.body;
  try {
    let amountPaid = 0;
    const subToUpdate = await Subscription.findById(subscriptionId).populate(
      "user"
    );
    // console.log(paymentRes);

    // if (paymentgateway === "paystack") {
    //   verificationResponse = await VerifyPaystackPayment(paymentRes.reference);
    //   amountPaid = formatNairaKobo(verificationResponse.data.amount);
    //   trxref = verificationResponse.data.reference;
    //   transactionid = verificationResponse.data.id;
    // } else {
    //   verificationResponse = await VerifyFlutterwavePayment(
    //     paymentRes.transaction_id
    //   );
    //   amountPaid = formatNaira(verificationResponse.data.amount);
    //   trxref = verificationResponse.data.reference;
    //   transactionid = verificationResponse.data.id;
    // }
    let description = `Invoice for subscription from ${formatDate(
      subToUpdate.updatedAt
    )} to ${formatDate(
      subToUpdate.expiresat
    )}. This includes ${newBeats} beats and ${newExtraguards} guards.`;

    let transactionReference = generateTransactionReference();

    console.log("Transaction Reference:", transactionReference);
    console.log("Total Cost:", totalCost);
    console.log("Payment Gateway:", paymentgateway);
    const paymentUrl =
      paymentgateway === "flutterwave"
        ? await initiateFlutterwavePayment({
            email: organizationData.email,
            totalamount: totalCost,
            tx_ref: transactionReference,
            description,
            currency: organizationData.currency || "NGN",
          })
        : await initiatePaystackPayment({
            email: organizationData.email,
            totalamount: totalCost,
            tx_ref: transactionReference,
            description,
          });

    // await Subscription.findByIdAndUpdate(subscriptionId, {
    //   user: organizationId,
    //   maxbeats,
    //   maxextraguards,
    //   totalamount,
    //   plan,
    //   expiresat,
    //   paymentgateway,
    //   paymentStatus: "complete",
    // });

    // const invoice = new Invoice({
    //   user: organizationId,
    //   subscription: subscription._id,
    //   description: "Subscription update",
    //   transactionid,
    //   trxref,
    // });

    const invoice = new Invoice({
      user: organizationId,
      maxbeats: newBeats,
      status: "pending",
      total: totalCost,
      extraguards: newExtraguards,
      amount: formatNaira(totalCost),
      paymentgateway,
      subscription: subToUpdate._id,
      description,
      title: "Subscription update",
      trxref: transactionReference,
      invoiceNumber,
    });

    invoice.save();

    res.json({ paymentUrl });
  } catch (error) {
    console.error("Error creating subscription:", error);
    throw error;
  }
};

const getSubscriptionsForUser = async (req, res, next) => {
  // Function to retrieve subscriptions for a user
  const organizationId = req?.params?.organizationId;
  const organizationData = await User.findById(organizationId);
  try {
    const subscriptions = await Subscription.find({
      user: organizationId,
      paymentstatus: "complete",
    }).sort({ createdAt: -1 });
    res.status(200).json(subscriptions);
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    throw error;
  }
};

const getCurrentSubscriptionForUser = async (req, res, next) => {
  const organizationId = req?.params?.organizationId;
  try {
    const now = new Date();

    const subscriptions = await Subscription.find({
      user: organizationId,
      paymentstatus: "complete",
      expiresat: { $gt: now },
    })
      .sort({ expiresat: 1 })
      .limit(1);

    if (subscriptions.length > 0) {
      return res.status(200).json(subscriptions[0]);
    } else {
      return res.status(200).json(null);
    }
  } catch (error) {
    console.error("Error fetching subscription:", error);
    throw error;
  }
};

const verifyPayment = async (req, res) => {
  const { tx_ref, reference, transaction_id } = req.body;
  try {
    const paymentGateway = reference ? "paystack" : "flutterwave";
    let paymentDetails;

    // Step 1: Verify payment with the relevant gateway
    if (paymentGateway === "paystack") {
      const paystackVerification = await axios.get(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          },
        }
      );
      paymentDetails = paystackVerification.data.data;
    } else {
      const flutterwaveVerification = await VerifyFlutterwavePayment(
        transaction_id
      );
      paymentDetails = flutterwaveVerification?.data;
    }

    // Step 2: Check if payment was successful
    if (
      paymentDetails?.status === "success" ||
      paymentDetails?.status === "successful"
    ) {
      const startTime = Date.now();
      const timeoutDuration = 60000; // 1 minute (60 seconds)

      // Step 3: Polling for Invoice status every 5 seconds
      const checkInvoiceStatus = async () => {
        const invoice = await Invoice.findOne({
          trxref: reference || tx_ref,
        });
        console.log(invoice);
        if (invoice) {
          if (invoice) {
            if (invoice.title.toLowerCase() === "subscription update") {
              invoice.status = "success";
              invoice.transactionid =
                paymentDetails.id || paymentDetails.transaction_id;

              const subscription = await Subscription.findById(
                invoice.subscription
              ).populate("user");

              console.log(
                Number(subscription.totalamount),
                Number(invoice.total)
              );
              console.log(
                Number(subscription.totalamount) + Number(invoice.total)
              );

              subscription.totalamount =
                Number(subscription.totalamount) + Number(invoice.total);
              subscription.maxextraguards =
                Number(subscription.maxextraguards) +
                Number(invoice.extraguards);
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
          return res.status(200).json({ status: "success" });
        } else if (Date.now() - startTime > timeoutDuration) {
          // If polling has taken more than 1 minute, exit with failure
          return res.status(408).json({
            status: "failed",
            message: "Invoice status check timed out",
          });
        } else {
          // Wait 5 seconds before checking again
          setTimeout(checkInvoiceStatus, 5000);
        }
      };

      checkInvoiceStatus(); // Start polling
    } else {
      return res
        .status(400)
        .json({ status: "failed", message: "Payment verification failed" });
    }
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error", error });
  }
};

const renewSubscription = async (req, res) => {
  const organizationId = req?.params?.organizationId;

  try {
    const user = await User.findById(organizationId).populate("subscriptions");

    // if (user.subscription.status !== "expired") {
    //   return res.status(400).json({ message: "Subscription is still active" });
    // }
    const renewedSubscription = await Subscription.findOneAndUpdate(
      { user: organizationId },
      {
        paymentstatus: "pending",
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
      { new: true }
    );

    const renewedSubscriptionData = await Subscription.findById(
      renewedSubscription._id
    ).populate("user");

    const paymentUrl =
      renewedSubscription.paymentGateway === "flutterwave"
        ? await initiateFlutterwavePayment(renewedSubscriptionData)
        : await initiatePaystackPayment(renewedSubscriptionData);

    console.log(paymentUrl);
    res.redirect(paymentUrl);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error renewing subscription", error });
  }
};

const OnboardUser = async (req, res, next) => {
  const userid = req.params.userid;
  const { plan, paymentgateway } = req.body;

  let user;
  try {
    user = await User.findById(userid);
    if (!user) {
      return next(new HttpError("Invalid User"));
    }
  } catch (error) {
    console.log(error);
    return next(new HttpError("Could Not Connect " + error, 401));
  }
  const invoiceNumber = generateInvoiceNumber();

  try {
    let newSubscription;
    let amountPaid;
    let trxref;
    let transactionid;
    let chargeAuthorization;
    let transactionReference = generateTransactionReference();
    // if (paymentgateway === "paystack") {
    //   verificationResponse = await VerifyPaystackPayment(response.reference);
    //   amountPaid = formatNairaKobo(verificationResponse.data.amount);
    //   trxref = verificationResponse.data.reference;
    //   transactionid = verificationResponse.data.id;

    //   chargeAuthorization = new ChargeAuthorizationModel({
    //     type: paymentgateway,
    //     authorization: verificationResponse.data.authorization,
    //   });
    // } else {
    //   verificationResponse = await VerifyFlutterwavePayment(
    //     response.transaction_id
    //   );

    //   chargeAuthorization = new ChargeAuthorizationModel({
    //     type: paymentgateway,
    //     authorization: verificationResponse.data,
    //   });

    //   amountPaid = formatNaira(verificationResponse.data.amount);
    //   trxref = verificationResponse.data.reference;
    //   transactionid = verificationResponse.data.id;
    // }

    newSubscription = new Subscription({
      user: userid,
      plan: plan?.type,
      maxbeats: plan?.numberofbeats,
      maxextraguards: plan?.extraguards,
      totalamount: plan?.amount,
      paymentgateway: paymentgateway,
      paymentstatus: "pending",
      startsAt: Date.now(),
      // transactionid: verificationResponse?.data.id,
      expiresat:
        plan?.type === "yearly"
          ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    let description = `Invoice for new subscription from ${formatDate(
      newSubscription.startsAt
    )} to ${formatDate(newSubscription.expiresat)}. This includes ${
      newSubscription.maxbeats
    } beats and ${newSubscription.maxextraguards} guards.`;

    const paymentUrl =
      paymentgateway === "flutterwave"
        ? await initiateFlutterwavePayment({
            email: user.email,
            totalamount: plan?.amount,
            tx_ref: transactionReference,
            description,
            isOnboard: true,
            currency: user.currency || "NGN",
          })
        : await initiatePaystackPayment({
            email: user.email,
            totalamount: plan?.amount,
            tx_ref: transactionReference,
            description,
            isOnboard: true,
          });

    // const invoice = await new Invoice({
    //   user: userid,
    //   subscription: newSubscription._id,
    //   description: "New subscription",
    //   transactionid: paymentResponse?.data.id,
    //   trxref: paymentResponse?.data.id,
    //   invoiceNumber,
    // });

    const invoice = new Invoice({
      user: userid,
      maxbeats: newSubscription.maxbeats,
      extraguards: newSubscription.maxextraguards,
      amount: formatNaira(plan?.amount),
      status: "pending",
      description: `Invoice for subscription from ${
        newSubscription.startsAt
          ? formatDate(newSubscription.startsAt)
          : "Your subscription end date"
      } to ${formatDate(newSubscription.expiresat)}. This includes ${
        newSubscription.maxbeats
      } beats and ${newSubscription.maxextraguards} guards.`,
      title: "Onboarding Subscription",
      paymentgateway,
      subscription: newSubscription._id,
      trxref: transactionReference,
      invoiceNumber,
    });

    await invoice.save();
    await newSubscription.save();

    // await sendSubscriptionMail({
    //   name: user.name,
    //   subject: "Guardtrol Subscription",
    //   email: user.email,
    //   plan: plan?.type,
    //   startsAt: formatDateTime(newSubscription?.startsAt),
    //   expiresat: formatDateTime(newSubscription?.expiresat),
    //   date: formatDateTime(newSubscription.createdat),
    //   title: "Subscription Successful",
    //   beats: newSubscription.maxbeats,
    //   guards: newSubscription.maxextraguards,
    //   amount: `₦${formatNumberWithCommas(plan?.amount)}`,
    // });

    res.json({ paymentUrl });
  } catch (err) {
    console.log(err);
    return next(new HttpError(`Subscription failed: ${err.message}`, 401));
  }
};
module.exports = {
  createSubscription,
  getCurrentSubscriptionForUser,
  getSubscriptionsForUser,
  updateSubscription,
  verifyPayment,
  OnboardUser,
  renewSubscription,
};
