const Invoice = require("../models/InvoiceModel");
const User = require("../models/user-model");
const mailer = require("../Emails/EmailController");
const { formatNumberWithCommas } = require("../Utils/Functions");
const { subscribe } = require("../routers/subscriptionRoutes");
const BeatModel = require("../models/BeatModel");
const { twilioClient } = require("../services/twilio");
const { formatPhoneNumber } = require("../services/twilio-services");

const sendAlert = async (req, res, next) => {
  const sameple = `
❗❗❗❗❗❗❗❗❗❗❗❗❗❗❗❗❗
❗❗❗Panic  Alert Notification❗❗❗❗
❗❗❗❗❗❗❗❗❗❗❗❗❗❗❗❗❗

Hello John Doe,

This is a notification to inform you that there is a panic alert triggered at your beat, Beat 12. Immediate attention is required!

Thank you,
Guardtrol Limited

🆘🆘🆘🆘🆘🆘🆘🆘🆘🆘🆘🆘🆘🆘🆘🆘
  
  `;
  try {
    const { beatId } = req.params;

    const beat = await BeatModel.findById(beatId).populate("user");
    if (!beat) {
      return res.status(404).json({ message: "Beat not found" });
    }

    const userWhatsAppNumber = beat?.user?.whatsappNumber;
    const userName = beat?.user?.name;
    const beatName = beat?.name;

    if (!userWhatsAppNumber) {
      return res
        .status(400)
        .json({ message: "User WhatsApp number not found" });
    }

    const message = await twilioClient.messages.create({
      from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
      to: `whatsapp:${formatPhoneNumber(userWhatsAppNumber)}`,
      contentSid: "HX7ab157b69211df6673ec2812b67876d9",
      contentVariables: JSON.stringify({
        1: `${userName}`,
        2: `${beatName}`,
      }),
      messagingServiceSid: "MG48ecb53b43fd9a628bc7af61638ec365",
    });

    res.status(200).json({ message: "Panic alert sent successfully" });
  } catch (error) {
    console.error("Error sending panic alert:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = {
  sendAlert,
};
