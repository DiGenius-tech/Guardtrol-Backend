const cron = require("node-cron");
const User = require("../models/user-model");
const Role = require("../models/roleModel");
const GuardModel = require("../models/GuardModel");
const BeatModel = require("../models/BeatModel");
const Log = require("../models/log-model");
const Modification = require("../models/modificationModel");
const { sendNotificationMail } = require("../Emails/mail-service");

cron.schedule("* * * * *", async () => {
  try {
    console.log("------------------------------------------");
    console.log("Running cron modification expiration check");

    const now = new Date();
    const reminderTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const expiringModifications = await Modification.find({
      status: "pending",
      reminder: { $ne: "sent" },
      expiresAt: { $lte: reminderTime, $gt: now },
    })
      .populate("beat")
      .populate("guard");

    for (let modification of expiringModifications) {
      const accountOwner = await User.findById(modification.organization);
      const managers = await Role.find({
        organization: modification.organization,
        name: "Manager",
      }).populate("user");

      const supervisor = await User.findById(modification.performer);

      const emails = [accountOwner.email];
      const whatsappNumbers = [accountOwner.whatsappNumber];

      if (managers) {
        managers.forEach((role) => {
          emails.push(role.user.email);
          whatsappNumbers.push(role.user.whatsappNumber);
        });
      }
      if (supervisor) {
        emails.push(supervisor.email);
        whatsappNumbers.push(supervisor.whatsappNumber);
      }

      for (const email of emails) {
        if (modification.type.includes("Guard")) {
          await sendNotificationMail({
            email,
            name: "User",
            header: `Reminder: Guard Modification for ${modification.guard?.name} is about to expire.`,
            subject: `Reminder: Guard Modification for ${modification.guard?.name} is about to expire.`,
            message1: `The guard modification for ${modification.guard?.name} will expire soon.`,
            message2: `Please review the modification request before it expires.`,
            title: `Guard Modification Expiration Reminder`,
          });
        }
        if (modification.type.includes("Beat")) {
          await sendNotificationMail({
            email,
            name: "User",
            header: `Reminder: Beat modification for ${modification.beat?.name} is about to expire.`,
            subject: `Reminder: Beat modification for ${modification.beat?.name} is about to expire.`,
            message1: `The beat modification for ${modification.beat?.name} will expire soon.`,
            message2: `Please review the modification request before it expires.`,
            title: `Beat modification Expiration Reminder`,
          });
        }
      }

      modification.reminder = "sent";
      modification.status = "no-response";

      modification.save();
    }

    const expiredModifications = await Modification.find({
      status: "pending",
      expiresAt: { $lte: now },
    });

    for (let modification of expiredModifications) {
      if (modification.type.includes("Guard")) {
        const guardData = await GuardModel.findById(modification.guard);
        if (guardData) {
          Object.assign(guardData, modification.previousState);
          await guardData.save();

          for (const key in modification.newState) {
            if (
              modification.previousState[key] !== undefined &&
              modification.previousState[key] !== null
            ) {
              guardData[key] = modification.previousState[key];
            } else {
              await GuardModel.updateOne(
                { _id: guardData._id },
                { $unset: { [key]: 1 } }
              );
            }
          }

          await Log.create({
            user: modification.organization,
            guard: modification.guard,
            message: `Guard: ${guardData.name} update was reverted`,
            type: "Guard Action",
          });

          const accountOwner = await User.findById(modification.organization);
          const managers = await Role.find({
            organization: modification.organization,
            name: "Manager",
          }).populate("user");

          const supervisor = await User.findById(modification.performer);

          const emails = [accountOwner.email];

          if (managers) {
            managers.forEach((role) => {
              if (role?.user?.email) {
                emails.push(role.user.email);
              } else {
                console.log(role?.user);
              }
            });
          }
          if (supervisor) {
            emails.push(supervisor.email);
          }

          for (const email of emails) {
            await sendNotificationMail({
              email,
              name: "User",
              header: `Modification failed due to no response: Guard Modification for ${guardData.name}.`,
              subject: `Modification failed due to no response: Guard Modification for ${guardData.name}.`,
              message1: `The guard modification for ${guardData.name} has been reverted due to inactivity.`,
              message2: `Assigned Beat: ${modification.beat?.name || "N/A"}.`,
              message3: `Please review the modification request.`,
              title: `Guard Modification failed due to no response.`,
            });
          }

          modification.status = "reverted";
          await modification.save();
        }
      } else if (modification.type.includes("Beat")) {
        const beatData = await BeatModel.findById(modification.beat);

        if (beatData) {
          for (const key in modification.newState) {
            if (
              modification.previousState[key] !== undefined &&
              modification.previousState[key] !== null
            ) {
              beatData[key] = modification.previousState[key];
            } else {
              await BeatModel.updateOne(
                { _id: beatData._id },
                { $unset: { [key]: 1 } }
              );
            }
          }

          await Log.create({
            user: modification.organization,
            beat: modification.beat,
            message: `Beat: ${beatData.name} update was reverted`,
            type: "Beat Action",
          });

          const accountOwner = await User.findById(modification.organization);
          const managers = await Role.find({
            organization: modification.organization,
            name: "Manager",
          }).populate("user");

          const supervisor = await User.findById(modification.performer);

          const emails = [accountOwner.email];

          if (managers) {
            managers.forEach((role) => {
              if (role?.user?.email) {
                emails.push(role.user.email);
              }
            });
          }
          if (supervisor.email) {
            emails.push(supervisor.email);
          }

          for (const email of emails) {
            await sendNotificationMail({
              email,
              name: "User",
              header: `Modification failed due to no response: Beat modification for ${beatData.name}.`,
              subject: `Modification failed due to no response: Beat modification for ${beatData.name}.`,
              message1: `The beat modification for ${beatData.name} has failed due to no response.`,
              message2: `Please review the modification request if necessary.`,
              title: `Beat modification failed due to no response.`,
            });
          }

          modification.status = "reverted";
          await modification.save();
        }
      }
    }

    console.log("Ran cron modification expiration check");
    console.log("------------------------------------------");
  } catch (error) {
    console.log(error);
  }
});
