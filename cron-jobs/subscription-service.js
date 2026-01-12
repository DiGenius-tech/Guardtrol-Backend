const cron = require("node-cron");
const Subscription = require("../models/subscriptionModel");
const InvoiceModel = require("../models/InvoiceModel");
const User = require("../models/user-model");
const {
  sendWhatsAppExpirationReminder,
} = require("../services/twilio-services");
const {
  sendNotificationMail,
  sendSubscriptionMail,
} = require("../Emails/mail-service");
const { RetryFlutterwaveRenewal } = require("../Utils/flutter");
const { RetryPaystackRenewal } = require("../Utils/paystack");
const {
  generateInvoiceNumber,
  calculateNewExpirationDate,
  formatNumberWithCommas,
  formatNairaKobo,
  formatNaira,
} = require("../Utils/Functions");
const {
  formatDateTime,
  formatDate,
  formatTime,
} = require("../Utils/dateUtils");

const sendExpirationNotifications = async (subscription, daysLeft) => {
  const user = await User.findById(subscription.user);
  if (!user) return;

  const message = `Your subscription will expire in ${daysLeft} days. Please renew your subscription to continue using our services.`;

  await sendNotificationMail({
    email: user.email,
    name: user.name,
    header: "Subscription Expiration Notice",
    subject: "Your subscription is expiring soon",
    message1: message,
    message2:
      "If you encounter any inconvenience, please reach out to our support team.",
    title: "Subscription Expiration Notice",
  });

  await sendWhatsAppExpirationReminder(user, daysLeft);
};

cron.schedule("0 0 * * *", async () => {
  // console.log("------------------------------------------");
  // console.log("Running cron subscription expiration check");

  const now = new Date();
  const sevenDaysFromNow = new Date(now);
  sevenDaysFromNow.setDate(now.getDate() + 7);
  const threeDaysFromNow = new Date(now);
  threeDaysFromNow.setDate(now.getDate() + 3);

  try {
    const subscriptionsExpiringIn7Days = await Subscription.find({
      expiresat: {
        $gte: sevenDaysFromNow.setHours(0, 0, 0, 0),
        $lt: sevenDaysFromNow.setHours(23, 59, 59, 999),
      },
    });

    const subscriptionsExpiringIn3Days = await Subscription.find({
      expiresat: {
        $gte: threeDaysFromNow.setHours(0, 0, 0, 0),
        $lt: threeDaysFromNow.setHours(23, 59, 59, 999),
      },
    });

    const validSubscriptionsIn7Days = await filterExpiringSubscriptions(
      subscriptionsExpiringIn7Days
    );
    const validSubscriptionsIn3Days = await filterExpiringSubscriptions(
      subscriptionsExpiringIn3Days
    );

    for (const subscription of validSubscriptionsIn7Days) {
      await sendExpirationNotifications(subscription, 7);
    }

    for (const subscription of validSubscriptionsIn3Days) {
      await sendExpirationNotifications(subscription, 3);
    }

    // console.log("Ran cron subscription expiration check");
    // console.log("------------------------------------------");
  } catch (error) {
    console.error("Error checking for expiring subscriptions:", error);
  }
});

async function filterExpiringSubscriptions(subscriptions) {
  const validSubscriptions = [];

  for (const subscription of subscriptions) {
    const hasNewerSubscription = await Subscription.exists({
      userId: subscription.userId,
      expiresat: { $gt: subscription.expiresat },
    });

    if (!hasNewerSubscription) {
      validSubscriptions.push(subscription);
    }
  }

  return validSubscriptions;
}

cron.schedule("*/1 * * * *", async () => {
  // console.log("------------------------------------------");
  // console.log("Running subscription renewal check");

  // Fetch expired subscriptions where the user doesn't have any active subscriptions
  const expiredSubscriptions = await Subscription.find({
    expiresat: { $lt: new Date() }, // Expired subscriptions
    paymentstatus: "complete", // Payment status is complete
    retries: { $lt: 2 }, // Retry less than 2 times
    recharged: { $ne: true }, // Not already recharged
  })
    .populate({
      path: "user",
      match: {
        subscriptions: {
          $not: {
            $elemMatch: {
              expiresat: { $gt: new Date() }, // Check if there is any active subscription
              paymentstatus: "complete", // Ensure it's fully paid
            },
          },
        },
      },
    })
    .populate("charge");

  // console.log(expiredSubscriptions);

  for (const subscription of expiredSubscriptions) {
    // If user is null, that means they have an active subscription and we skip
    if (!subscription.user) {
      // console.log(
      //   `Skipping user ${subscription.user.email} as they have an active subscription.`
      // `);
      continue;
    }

    try {
      let renewalResponse;
      let invoiceNumber;
      let newInvoice;
      let transactionid;
      let trxref;
      let amountPaid = 0;
      let newSubscription;

      if (subscription.paymentgateway === "paystack") {
        renewalResponse = await RetryPaystackRenewal(subscription);

        //         if (renewalResponse.data?.status === "success") {
        //           trxref = renewalResponse.data.reference;
        //           transactionid = renewalResponse.data.id;
        //           amountPaid = formatNairaKobo(renewalResponse.data.amount);
        //         }
        //       } else if (subscription.paymentgateway === "flutterwave") {
        //         renewalResponse = await RetryFlutterwaveRenewal(subscription);

        if (renewalResponse) {
          trxref = renewalResponse.data.reference;
          transactionid = renewalResponse.data.id;
          amountPaid = formatNaira(renewalResponse.data.amount);
        }
      }

      if (renewalResponse?.data?.status === "success") {
        invoiceNumber = generateInvoiceNumber();
        subscription.recharged = true;

        newSubscription = new Subscription({
          user: subscription.user._id, // Ensure we use the user's ID
          maxbeats: subscription.maxbeats,
          maxextraguards: subscription.maxextraguards,
          charge: subscription.charge._id,
          totalamount: subscription.totalamount,
          retries: 0,
          startsAt: Date.now(),
          plan: subscription.plan,
          expiresat: calculateNewExpirationDate(Date.now(), subscription.plan),
          paymentgateway: subscription.paymentgateway,
          paymentStatus: "complete",
        });

        newInvoice = new InvoiceModel({
          user: subscription.user._id,
          maxbeats: newSubscription.maxbeats,
          extraguards: newSubscription.maxextraguards,
          amount: amountPaid,
          description: `Invoice for subscription from ${
            newSubscription.startsAt
              ? formatDate(newSubscription.startsAt)
              : "Your subscription end date"
          } to ${formatDate(newSubscription.expiresat)}. This includes ${
            newSubscription.maxbeats
          } beats and ${newSubscription.maxextraguards} guards.`,
          title: "Subscription Renewal",
          paymentgateway: subscription.paymentgateway,
          transactionid,
          trxref,
          invoiceNumber,
        });

        subscription.user.subscriptions.push(newSubscription._id);
        await subscription.user.save();
        await newSubscription.save();
        await newInvoice.save();
        await subscription.save();

        //         await sendSubscriptionMail({
        //           name: subscription.user.name,
        //           subject: "Subscription Renewal Successful",
        //           email: subscription.user.email,
        //           plan: newSubscription.plan,
        //           date: formatDateTime(newSubscription.createdat),
        //           title: "Subscription Renewal Successful",
        //           beats: newSubscription.maxbeats,
        //           startsAt: formatDateTime(newSubscription.startsAt),
        //           expiresat: formatDateTime(newSubscription.expiresat),
        //           guards: newSubscription.maxextraguards,
        //           amount: `₦${formatNumberWithCommas(newSubscription.totalamount)}`,
        //         });

        await sendNotificationMail({
          email: subscription.user.email,
          name: subscription.user.name,
          header: "Subscription Renewal.",
          subject: "Subscription Renewal.",
          message1: "Your subscription has been renewed.",
          title: "Subscription Renewal.",
        });
      } else {
        subscription.retries += 1;
        await subscription.save();

        //         if (subscription.retries >= 2) {
        //           subscription.autoRenewal = "failed";
        //           await subscription.save();

        //           await sendNotificationMail({
        //             email: subscription.user.email,
        //             name: subscription.user.name,
        //             header: "Subscription Renewal Failed",
        //             subject: "Subscription Renewal Failed",
        //             message1:
        //               "Your subscription renewal has failed after multiple attempts.",
        //             message2:
        //               "You will not be able to access your account until payment is processed.",
        //             title: "Subscription Renewal Failed",
        //           });
        //         }
        //       }

        // console.log("Ran subscription renewal check");
        // console.log("------------------------------------------");
      }
    } catch (error) {
      subscription.retries += 1;
      await subscription.save();
      console.error("Renewal failed:", error);
    }
  }
});
