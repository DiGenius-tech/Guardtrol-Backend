const nodemailer = require("nodemailer");
const { loadPartials, generateEmailContent } = require("./partials");

const transporter = nodemailer.createTransport({
  host: "natxult1.armadaservers.com",
  port: 465,
  secure: true,
  auth: {
    user: "noreply@alphatrol.com",
    pass: "DpOBtVsYaXq",
  },
});

const sendEmail = async (to, subject, content) => {
  const mailOptions = {
    from: "noreply@alphatrol.com",
    to,
    subject,
    html: content,
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      return console.error(error);
    }

    console.log("Message sent: %s", info.response);
    return true;
  });
};

const sendVerificationMail = async (props) => {
  const content = generateEmailContent(
    {
      title: "Email Verification",
      code: props.code,
      name: props.name,
    },
    "verify-account"
  );
  await sendEmail(props.email, "Let's Confirm It's Really You", content);
};

const sendWelcomeMail = async (props) => {
  const content = generateEmailContent(
    {
      title: "Welcome to Guardtrol",
      name: props.name,
    },
    "welcome"
  );
  await sendEmail(props.email, "Welcome to Guardtrol", content);
};

const sendPasswordResetLink = async (props) => {
  const content = generateEmailContent(
    {
      title: "Reset Your Password",
      token: props.token,
      name: props.name,
    },
    "reset-password"
  );
  await sendEmail(props.email, "Reset Your Password", content);
};

const sendPasswordResetSuccessMail = async (props) => {
  const content = generateEmailContent(
    {
      title: "You Have Changed Your Password",
    },
    "PasswordResetSuccessMail"
  );
  await sendEmail(props.email, "You Have Changed Your Password", content);
};

const sendNotificationMail = async (props) => {
  const content = generateEmailContent(
    {
      title: props.title,
      header: props.header,
      name: props.name,
      message1: props.message1 || null,
      message2: props.message2 || null,
      message3: props.message3 || null,
    },
    "notification"
  );
  await sendEmail(props.email, props.subject, content);
};

const sendSubscriptionMail = async (props) => {
  const content = generateEmailContent(
    {
      title: props.title,
      header: props.header,
      name: props.name,
      plan: props.plan,
      beats: props.beats,
      startsAt: props.startsAt,
      expiresat: props.expiresat,
      guards: props.guards,
      date: props.date,
      amount: props.amount,
    },
    "transaction-receipt"
  );
  await sendEmail(props.email, props.subject, content);
};

const sendSubscriptionUpdateMail = async (props) => {
  const content = generateEmailContent(
    {
      title: props.title,
      header: props.header,
      name: props.name,
      plan: props.plan,
      beats: props.beats,
      maxextraguards: props.maxextraguards,
      date: props.date,
      amount: props.amount,
    },
    "subscription-update"
  );
  await sendEmail(props.email, props.subject, content);
};

module.exports = {
  loadPartials,
  sendVerificationMail,
  sendWelcomeMail,
  sendPasswordResetLink,
  sendPasswordResetSuccessMail,
  sendNotificationMail,
  sendSubscriptionMail,
  sendSubscriptionUpdateMail,
};
