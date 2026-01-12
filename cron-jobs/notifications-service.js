const cron = require("node-cron");
const { transporter } = require("../Emails/EmailController");
const { twilioClient } = require("../services/twilio");
const Beat = require("../models/BeatModel");
const Patrol = require("../models/patrolModel");
const PatrolInstance = require("../models/patrolInstanceModel");
const ClockLogModel = require("../models/ClockLog-Model");
const Role = require("../models/roleModel");
const {
  sendWhatsAppMessageStart,
  sendWhatsAppMessageEnd,
} = require("../services/twilio-services");
process.env.TZ = "Africa/Lagos";

const weeklyConditions = {
  $or: [
    { notificationFrequency: "weekly" },
    { notificationFrequency: { $exists: false } },
  ],
};

const dailyConditions = {
  $or: [{ notificationFrequency: "daily" }],
};

// Daily 9:00 AM Notification
// cron.schedule(
//   "0 9 * * 1",
//   async () => {
//     console.log("Sending daily 9:00 AM notifications...");
//     await sendWhatsAppMessageStart(dailyConditions);
//     console.log("Daily 9:00 AM notifications sent.");
//   },
//   {
//     scheduled: true,
//     timezone: "Africa/Lagos",
//   }
// );

// Daily 5:00 PM Notification
cron.schedule(
  "0 17 * * 5",
  async () => {
    console.log("Sending daily 5:00 PM notifications...");
    await sendWhatsAppMessageEnd(dailyConditions);
    console.log("Daily 5:00 PM notifications sent.");
  },
  {
    scheduled: true,
    timezone: "Africa/Lagos",
  }
);

// Weekly Monday 9:00 AM Notification
cron.schedule(
  "0 9 * * 1",
  async () => {
    console.log("Sending weekly start notifications...");
    await sendWhatsAppMessageStart(weeklyConditions);
    console.log("Weekly start notifications sent.");
  },
  {
    scheduled: true,
    timezone: "Africa/Lagos",
  }
);

// Weekly Friday 5:00 PM Notification
cron.schedule(
  "0 17 * * 5",
  async () => {
    console.log("Sending weekly end notifications...");
    await sendWhatsAppMessageEnd(weeklyConditions);
    console.log("Weekly end notifications sent.");
  },
  {
    scheduled: true,
    timezone: "Africa/Lagos",
  }
);
