const Patrol = require("../models/patrolModel");
const User = require("../models/user-model");
const Beat = require("../models/BeatModel");
const Role = require("../models/roleModel");
const ClockLogModel = require("../models/ClockLog-Model");
const PatrolInstance = require("../models/patrolInstanceModel");
const { twilioClient } = require("./twilio");

function formatPhoneNumber(phoneNumber) {
  if (phoneNumber.startsWith("0")) {
    return phoneNumber.replace(/^0/, "+234");
  }
  return phoneNumber;
}

const senderWhatsappNumber = "+2348174634783";
const toWhatsappNumber = "+2349054551017";

const mailOptions = {
  from: "your-email@example.com",
  to: "mgiwa78@gmail.com",
  subject: "Weekly Report",
  text: "This is your weekly report.",
};

async function sendWeeklyEmail() {
  try {
    const info = await transporter.sendMail(mailOptions);

    console.log("Email sent:", info.messageId);
  } catch (error) {
    console.error("Error sending email:", error);
  }
}

async function sendWhatsAppMessageStart(conditions) {
  try {
    const users = await User.find(conditions);
    const userIds = users.map((user) => user._id);

    const allBeats = await Beat.find({ user: { $in: userIds } })
      .populate("guards")
      .populate("user");
    const allAssignedBeatsRoles = await Role.find({ user: { $in: userIds } })
      .populate("user")
      .populate("assignedBeats");

    const assignedBeatsData = await Promise.all(
      allAssignedBeatsRoles
        .filter(
          (role) =>
            (role.name === "Supervisor" ||
              role.name === "Manager" ||
              role.name === "Client") &&
            role.assignedBeats.length
        )
        .flatMap((supRole) =>
          supRole.assignedBeats.map(async (supRoleBeat) => {
            const bPatrols = await Patrol.find({ beat: supRoleBeat._id });
            return {
              userWhatsAppNumber: supRole.user?.whatsappNumber,
              beatName: supRoleBeat.name,
              userName: supRole.user?.name,
              activeGuards: supRoleBeat.guards?.filter((g) => g?.isactive)
                .length,
              patrolsSheduled: bPatrols.length,
              inActiveGuards: supRoleBeat.guards?.filter((g) => !g?.isactive)
                .length,
            };
          })
        )
    );

    const beatData = allBeats.map(async (be) => {
      const bPatrols = await Patrol.find({ beat: be._id });
      return {
        userWhatsAppNumber: be?.user?.whatsappNumber,
        beatName: be.name,
        userName: be?.user?.name,
        activeGuards: be?.guards?.filter((g) => g?.isactive)?.length,
        patrolsSheduled: bPatrols?.length,
        inActiveGuards: be?.guards?.filter((g) => !g?.isactive)?.length,
      };
    });

    const data = await Promise.all([...beatData, ...assignedBeatsData]);

    const sending = data.map(async (element) => {
      if (element.userWhatsAppNumber) {
        try {
          await twilioClient.messages.create({
            from: `whatsapp:${senderWhatsappNumber}`,
            to: `whatsapp:${formatPhoneNumber(element.userWhatsAppNumber)}`,
            contentSid: "HXc38e20b8174ea3248c851cc89e007eff",
            contentVariables: JSON.stringify({
              1: `${element?.userName}`,
              2: `${element?.beatName}`,
              3: `${element?.activeGuards}`,
              4: `${element?.patrolsSheduled}`,
              5: `${element?.inActiveGuards}`,
            }),
            messagingServiceSid: "MG48ecb53b43fd9a628bc7af61638ec365",
          });
        } catch (error) {
          console.error(
            `Error sending message to ${element.userWhatsAppNumber}:`,
            error
          );
        }
      }
    });

    await Promise.all(sending);

    console.log("WhatsApp messages sent successfully.");
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
  }
}

async function sendWhatsAppMessageEnd(conditions) {
  try {
    const users = await User.find(conditions);
    const userIds = users.map((user) => user._id);

    const allBeats = await Beat.find({ user: { $in: userIds } })
      .populate("guards")
      .populate("user");
    const allAssignedBeatsRoles = await Role.find({ user: { $in: userIds } })
      .populate("user")
      .populate("assignedBeats");

    // Calculate the date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);
    const dateRange = `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`;

    const assignedBeatsData = await Promise.all(
      allAssignedBeatsRoles
        .filter(
          (role) =>
            (role.name === "Supervisor" ||
              role.name === "Manager" ||
              role.name === "Client") &&
            role.assignedBeats.length
        )
        .flatMap((supRole) =>
          supRole.assignedBeats.map(async (supRoleBeat) => {
            const bPatrols = await Patrol.find({ beat: supRoleBeat._id });
            const patrolInstances = await PatrolInstance.find({
              beat: supRoleBeat._id,
            }).populate("guard");

            const clockLogs = await ClockLogModel.find({
              beat: supRoleBeat._id,
            });

            const totalGuards = supRoleBeat?.guards?.length;
            const totalGuardsClockIns = clockLogs.filter(
              (log) => log.type === "clock in"
            ).length;

            const completedPatrols = patrolInstances?.filter(
              (patrol) => patrol.status === "completed"
            ).length;
            const uncompletedPatrols =
              patrolInstances.length - completedPatrols;

            const guardPatrols = supRoleBeat?.guards?.map((guard) => {
              const completedPatrolsByGuard = patrolInstances.filter(
                (patrol) =>
                  patrol?.guard?.equals(guard._id) &&
                  patrol?.status === "completed"
              ).length;
              return { guard, completedPatrolsByGuard };
            });

            let highestCompletedPatrols = [];
            let lowestCompletedPatrols = [];

            if (guardPatrols.length) {
              highestCompletedPatrols = guardPatrols?.reduce(
                (max, curr) =>
                  curr?.completedPatrolsByGuard > max?.completedPatrolsByGuard
                    ? curr
                    : max,
                guardPatrols[0]
              );

              lowestCompletedPatrols = guardPatrols?.reduce(
                (min, curr) =>
                  curr?.completedPatrolsByGuard < min?.completedPatrolsByGuard
                    ? curr
                    : min,
                guardPatrols[0]
              );
            }
            console.log(supRoleBeat.name);
            console.log(highestCompletedPatrols);
            console.log(lowestCompletedPatrols);
            return {
              userWhatsAppNumber: supRole.user?.whatsappNumber,
              userName: supRole.user?.name,
              beatName: supRoleBeat.name,
              dateRange,
              totalGuards,
              totalGuardsClockIns,
              completedPatrols: `${completedPatrols}`,
              uncompletedPatrols: `${uncompletedPatrols}`,
              guardWithHighestCompletedPatrols: `${
                highestCompletedPatrols?.guard?.name || "N/A"
              }`,
              highestCompletedPatrols: `${
                highestCompletedPatrols?.completedPatrolsByGuard || "N/A"
              }`,
              guardWithLowestCompletedPatrols: `${
                lowestCompletedPatrols?.guard?.name || "N/A"
              }`,
              lowestCompletedGuardPatrols: `${
                lowestCompletedPatrols?.completedPatrolsByGuard || "N/A"
              }`,
            };
          })
        )
    );

    const beatData = allBeats.map(async (be) => {
      const bPatrols = await Patrol.find({ beat: be._id });
      const patrolInstances = await PatrolInstance.find({
        beat: be._id,
      }).populate("guard");

      const clockLogs = await ClockLogModel.find({ beat: be._id });

      const totalGuards = be?.guards?.length;
      const totalGuardsClockIns = clockLogs.filter(
        (log) => log.type === "clock in"
      ).length;

      const completedPatrols = patrolInstances?.filter(
        (patrol) => patrol.status === "completed"
      ).length;
      const uncompletedPatrols = patrolInstances.length - completedPatrols;

      const guardPatrols = be?.guards?.map((guard) => {
        const completedPatrolsByGuard = patrolInstances.filter(
          (patrol) =>
            patrol?.guard?.equals(guard._id) && patrol?.status === "completed"
        ).length;
        return { guard, completedPatrolsByGuard };
      });

      let highestCompletedPatrols = [];
      let lowestCompletedPatrols = [];

      if (guardPatrols.length) {
        highestCompletedPatrols = guardPatrols?.reduce(
          (max, curr) =>
            curr?.completedPatrolsByGuard > max?.completedPatrolsByGuard
              ? curr
              : max,
          guardPatrols[0]
        );

        lowestCompletedPatrols = guardPatrols?.reduce(
          (min, curr) =>
            curr?.completedPatrolsByGuard < min?.completedPatrolsByGuard
              ? curr
              : min,
          guardPatrols[0]
        );
      }
      console.log(be.name);
      console.log(highestCompletedPatrols);
      console.log(lowestCompletedPatrols);
      return {
        userWhatsAppNumber: be?.user?.whatsappNumber,
        userName: be?.user?.name,
        beatName: be.name,
        dateRange,
        totalGuards,
        totalGuardsClockIns,
        completedPatrols: `${completedPatrols}`,
        uncompletedPatrols: `${uncompletedPatrols}`,
        guardWithHighestCompletedPatrols: `${
          highestCompletedPatrols?.guard?.name || "N/A"
        }`,
        highestCompletedPatrols: `${
          highestCompletedPatrols?.completedPatrolsByGuard || "N/A"
        }`,
        guardWithLowestCompletedPatrols: `${
          lowestCompletedPatrols?.guard?.name || "N/A"
        }`,
        lowestCompletedGuardPatrols: `${
          lowestCompletedPatrols?.completedPatrolsByGuard || "N/A"
        }`,
      };
    });

    const data = await Promise.all([...beatData, ...assignedBeatsData]);

    const sending = data.map(async (element) => {
      if (element.userWhatsAppNumber) {
        try {
          await twilioClient.messages.create({
            from: `whatsapp:${senderWhatsappNumber}`,
            to: `whatsapp:${formatPhoneNumber(element.userWhatsAppNumber)}`,
            contentSid: "HX0d08e90588e6a60fa158cc2180e354e8",
            contentVariables: JSON.stringify({
              1: `${element.userName}`,
              2: `${element.beatName}`,
              3: `${element.dateRange}`,
              4: `${element.totalGuards}`,
              5: `${element.totalGuardsClockIns}`,
              6: `${element.completedPatrols}`,
              7: `${element.uncompletedPatrols}`,
              8: `${element.guardWithHighestCompletedPatrols}`,
              9: `${element.highestCompletedPatrols}`,
              10: `${element.guardWithLowestCompletedPatrols}`,
              11: `${element.lowestCompletedGuardPatrols}`,
            }),
            messagingServiceSid: "MG48ecb53b43fd9a628bc7af61638ec365",
          });
        } catch (error) {
          console.error(
            `Error sending message to ${element.userWhatsAppNumber}:`,
            error
          );
        }
      }
    });

    await Promise.all(sending);

    console.log("WhatsApp messages sent successfully.");
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
  }
}

async function sendWhatsAppExpirationReminder(user, daysLeft) {
  try {
    if (user.whatsappNumber) {
      try {
        await twilioClient.messages
          .create({
            from: `whatsapp:${senderWhatsappNumber}`,
            to: `whatsapp:${formatPhoneNumber(user.whatsappNumber)}`,
            contentSid: "HXf3d0f472d76d3839d95cd6b323fbc67e",
            contentVariables: JSON.stringify({
              1: `${user.name}`,
              2: `${daysLeft}`,
            }),
            messagingServiceSid: "MG48ecb53b43fd9a628bc7af61638ec365",
          })
          .then((message) => console.log(message));
      } catch (error) {
        console.error(
          `Error sending message to ${user.whatsappNumber}:`,
          error
        );
      }
    }

    console.log("WhatsApp message sent successfully.");
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
  }
}

async function sendWhatsAppRequestExpirationReminder(user, modification) {
  try {
    if (user.whatsappNumber) {
      try {
        await twilioClient.messages
          .create({
            from: `whatsapp:${senderWhatsappNumber}`,
            to: `whatsapp:${formatPhoneNumber(user.whatsappNumber)}`,
            contentSid: "HXf3d0f472d76d3839d95cd6b323fbc67e",
            contentVariables: JSON.stringify({
              1: `${user.name}`,
              2: `${modification.performer.name}`,
              4: `${modification.type}`,
              5: `${modification.previousState.name}`,
            }),
            messagingServiceSid: "MG48ecb53b43fd9a628bc7af61638ec365",
          })
          .then((message) => console.log(message));
      } catch (error) {
        console.error(
          `Error sending message to ${user.whatsappNumber}:`,
          error
        );
      }
    }

    console.log("WhatsApp message sent successfully.");
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
  }
}

module.exports.sendWhatsAppMessageStart = sendWhatsAppMessageStart;
module.exports.formatPhoneNumber = formatPhoneNumber;
module.exports.sendWhatsAppMessageEnd = sendWhatsAppMessageEnd;
module.exports.sendWhatsAppExpirationReminder = sendWhatsAppExpirationReminder;
module.exports.sendWhatsAppRequestExpirationReminder =
  sendWhatsAppRequestExpirationReminder;
module.exports.formatPhoneNumber = formatPhoneNumber;
