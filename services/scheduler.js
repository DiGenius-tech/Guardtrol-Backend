const cron = require("node-cron");
const { sendWeeklyEmail } = require("./notifications");

cron.schedule(
  "0 9 * * 1",
  () => {
    // Call function to send email notification
    sendWeeklyEmail();
  },
  {
    timezone: "Your/Timezone", // Specify your timezone
  }
);
