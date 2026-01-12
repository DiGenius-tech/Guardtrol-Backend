const { sendNotificationMail } = require("../Emails/mail-service");
const BeatModel = require("../models/BeatModel");
const cron = require("node-cron");

cron.schedule("*/10 * * * *", async () => {
  console.log("------------------------------------------");
  console.log("Running beat inactivity check");

  const now = new Date();
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  console.log("Two hours ago:", twoHoursAgo);

  try {
    const inactiveBeats = await BeatModel.find({
      beatTrigger: true,
      isactive: true,
      lastseen: { $lt: twoHoursAgo },
    }).populate("user");

    console.log("Inactive beats:", inactiveBeats);

    for (const beat of inactiveBeats) {
      const owner = beat.user;
      console.log("Owner details:", owner);

      if (!owner) {
        console.log(`No owner found for beat: ${beat.name}`);
        continue;
      }

      const message = `Your beat "${beat.name}" has been inactive for more than two hours. Please check the status.`;

      await sendNotificationMail({
        email: owner.email,
        name: owner.name,
        header: "Beat Inactivity Alert",
        subject: "Your beat has been inactive",
        message1: message,
        message2: "Please take the necessary actions to resolve this issue.",
        title: "Beat Inactivity Alert",
      });

      console.log(`Notification sent to ${owner.email} for beat: ${beat.name}`);
    }

    console.log("Completed beat inactivity check");
    console.log("------------------------------------------");
  } catch (error) {
    console.error("Error during beat inactivity check:", error);
  }
});
