const express = require("express");
const bodyParser = require("body-parser");
const User = require("../models/user-model");
const Subscription = require("../models/subscriptionModel");
const HttpError = require("../models/error-model");
const https = require("https");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const Invoice = require("../models/InvoiceModel");
const ChargeAuthorizationModel = require("../models/chargeAuthorization");

const mailer = require("../Emails/EmailController");
const Role = require("../models/roleModel");
const {
  sendVerificationMail,
  sendWelcomeMail,
  sendPasswordResetSuccessMail,
  sendNotificationMail,
  sendSubscriptionMail,
} = require("../Emails/mail-service");
const BeatModel = require("../models/BeatModel");
const GuardModel = require("../models/GuardModel");
const {
  formatNumberWithCommas,
  generateInvoiceNumber,
  formatNairaKobo,
  formatNaira,
} = require("../Utils/Functions");
const { populate } = require("../models/modificationModel");
const { default: mongoose } = require("mongoose");
const { sendPasswordResetLink } = require("../Emails/mail-service");
const { GUARDTROL_SECRET_KEY } = require("../Utils/constants");
const {
  formatDateTime,
  formatDate,
  formatTime,
} = require("../Utils/dateUtils");
const { VerifyPaystackPayment } = require("../Utils/paystack");
const { VerifyFlutterwavePayment } = require("../Utils/flutter");
const app = express();
app.use(bodyParser.json());

const SignUp = async (req, res, next) => {
  try {
    const hashedPassword = await bcrypt.hash(req.body.password, 12);

    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      return next(
        new HttpError("This user already exists, login instead", 500)
      );
    }

    const user = new User({
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      isOwner: true,
      password: hashedPassword,
      privacyPolicyAccepted: true,
      termsOfUseAccepted: true,
      dataPrivacyAccepted: true,
      currency: req.body.currency || 'NGN',
      countryCode: req.body.countryCode || '+234'
    });

    const newUserRole = new Role({
      name: "Owner",
      user: user._id,
      organization: user._id,
    });

    await newUserRole.save();
    user.roles = [newUserRole._id];
    user.organization = user._id;

    const savedUser = await user.save();

    await sendWelcomeMail({ name: user.name, email: user.email });

    const token = jwt.sign(
      { userId: savedUser.id, email: savedUser.email },
      GUARDTROL_SECRET_KEY
    );

    const userdata = await User.findById(savedUser._id)
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      });

    res.status(201).json({
      token: token,
      userid: savedUser._id,
      _id: savedUser._id,
      roles: userdata.roles,
      email: savedUser.email,
      emailverified: savedUser.emailverified,
      name: savedUser.name,
      whatsappNumber: savedUser.whatsappNumber,
      notificationFrequency: savedUser.notificationFrequency,
      clientid: savedUser.clientid,
      image: savedUser.image,
      isOwner: savedUser.isOwner,
      onboardingcomplete: savedUser.onboardingcomplete,
      privacyPolicyAccepted: savedUser.privacyPolicyAccepted,
      termsOfUseAccepted: savedUser.termsOfUseAccepted,
      dataPrivacyAccepted: savedUser.dataPrivacyAccepted,
      currency: savedUser.currency,
      countryCode: savedUser.countryCode
    });
  } catch (error) {
    console.error("Signup Failed", error);
    return next(new HttpError("Signup Failed: " + error.message, 500));
  }
};

const GoogleSignUp = async (req, res, next) => {
  const { data, currency } = req.body;
  console.log(currency)
  try {
    let existingUser = await User.findOne({ email: data.email }).populate(
      "roles"
    );
    if (existingUser) {
      return next(
        new HttpError("This User Already Exists, Login Instead", 500)
      );
    }

    const user = new User({
      name: data.name,
      isOwner: true,
      email: data.email,
      image: data.picture,
      emailverified: true,
      privacyPolicyAccepted: false,
      termsOfUseAccepted: false,
      dataPrivacyAccepted: false,
      currency: currency || 'NGN',
      countryCode: data.countryCode || 'NG'
    });
    user.organization = user._id;

    const newUserRole = new Role({
      name: "Owner",
      user: user._id,
      organization: user._id,
    });

    await newUserRole.save();
    user.roles = [newUserRole._id];
    user.organization = user._id;

    const savedUser = await user.save();
    await sendWelcomeMail({ name: user.name, email: user.email });

    const token = jwt.sign(
      { userId: savedUser.id, email: savedUser.email },
      GUARDTROL_SECRET_KEY
    );

    const userdata = await User.findById(savedUser._id)
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      });

    res.status(201).json({
      token: token,
      userid: savedUser._id,
      _id: savedUser._id,
      email: savedUser.email,
      name: savedUser.name,
      roles: userdata.roles,
      organization: savedUser.organization,
      isOwner: savedUser.isOwner,
      clientid: savedUser.clientid,
      image: savedUser.image,
      emailverified: savedUser.emailverified,
      onboardingcomplete: savedUser.onboardingcomplete,
      privacyPolicyAccepted: savedUser.privacyPolicyAccepted,
      termsOfUseAccepted: savedUser.termsOfUseAccepted,
      dataPrivacyAccepted: savedUser.dataPrivacyAccepted,
      currency: savedUser.currency,
      countryCode: savedUser.countryCode
    });
  } catch (error) {
    console.error("Google Signup Failed", error);
    return next(new HttpError("Signup Failed: " + error.message, 500));
  }
};

const SignIn = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email })
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      });
    console.log(existingUser);
    if (!existingUser) {
      return next(new HttpError("No User Exists For This Email Address", 401));
    }

    if (existingUser.status === "disabled") {
      return next(
        new HttpError(
          "This User has be deactivated, kindly contact support",
          401
        )
      );
    }

    if (!existingUser.password) {
      return next(new HttpError("Invalid Password", 401));
    }

    const isValidPassword = await bcrypt.compare(
      password,
      existingUser.password
    );

    if (!isValidPassword) {
      return next(new HttpError("Incorrect Password", 401));
    }

    const token = jwt.sign(
      { userId: existingUser.id, email: existingUser.email },
      GUARDTROL_SECRET_KEY
    );
    res.status(200).json({
      token,
      userid: existingUser._id,
      _id: existingUser._id,
      email: existingUser.email,
      isOwner: existingUser.isOwner,
      emailverified: existingUser.emailverified,
      phone: existingUser.phone,
      roles: existingUser?.roles?.filter((ro) => ro?.organization),
      organization: existingUser.organization,
      whatsappNumber: existingUser.whatsappNumber,
      notificationFrequency: existingUser.notificationFrequency,
      address: existingUser.address,
      name: existingUser.name,
      clientid: existingUser.clientid,
      subAccount: existingUser?.subAccount,
      image: existingUser.image,
      emailverified: existingUser.emailverified,
      onboardingcomplete: existingUser.onboardingcomplete,
      currency: existingUser.currency,
      countryCode: existingUser.countryCode
    });
  } catch (error) {
    console.error("Signin Failed", error);
    return next(new HttpError("Signin Failed: " + error.message, 500));
  }
};

const GoogleSignIn = async (req, res, next) => {
  const { data } = req.body;

  try {
    const existingUser = await User.findOne({ email: data.email })
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      });

    if (!existingUser) {
      return next(new HttpError("No User Exists For This Email", 401));
    }

    if (existingUser.status === "disabled") {
      return next(
        new HttpError(
          "This User has be deactivated, kindly contact support",
          401
        )
      );
    }

    const token = jwt.sign(
      { userId: existingUser.id, email: existingUser.email },
      GUARDTROL_SECRET_KEY,
      { expiresIn: "10h" }
    );

    res.status(200).json({
      token,
      userid: existingUser.id,
      _id: existingUser._id,
      email: existingUser.email,
      name: existingUser.name,
      roles: existingUser.roles,
      organization: existingUser.organization,
      isOwner: existingUser.isOwner,
      clientid: existingUser.clientid,
      image: existingUser.image,
      emailverified: existingUser.emailverified,
      onboardingcomplete: existingUser.onboardingcomplete,
      currency: existingUser.currency,
      countryCode: existingUser.countryCode
    });
  } catch (error) {
    console.error("Google Signin Failed", error);
    return next(new HttpError("Signin Failed: " + error.message, 500));
  }
};

const FinishOnboarding = async (req, res, next) => {
  const userid = req.params.userid;
  let user;
  try {
    user = await User.findById(userid)
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      });
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!user) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }

  user.onboardingcomplete = true;
  await user.save();

  try {
    token = jwt.sign(
      { userId: user._id, email: user.email },
      GUARDTROL_SECRET_KEY,
      { expiresIn: "48h" }
    );

    res.status(201).json({
      token: token,
      userid: user.id,
      _id: user._id,
      email: user.email,
      isOwner: user.isOwner,
      emailverified: user.emailverified,
      roles: user.roles,
      name: user.name,
      clientid: user.clientid,
      image: user.image,
      onboardingcomplete: user.onboardingcomplete,
    });
  } catch (error) {
    const err = new HttpError("An Error Occured" + error, 500);
    return next(err);
  }
};

const getUser = async (req, res, next) => {
  const userid = req.params.userid;
  let user;
  try {
    user = await User.findById(userid)
      .populate({
        path: "subscriptions",
        model: Subscription,
      })
      .populate("roles")
      .populate({
        path: "roles",
        populate: {
          path: "organization",
        },
      })
      .populate({
        path: "beats",
        model: BeatModel,
      })
      .populate({
        path: "guards",
        model: GuardModel,
      });

    // user = { ...user, roles: user.roles.filter((ro) => ro.organization) };

    return res.status(200).json({
      userid: user._id,
      _id: user._id,
      email: user.email,
      isOwner: user.isOwner,
      emailverified: user.emailverified,
      phone: user.phone,
      roles: user?.roles?.filter((ro) => ro?.organization),
      organization: user.organization,
      whatsappNumber: user.whatsappNumber,
      notificationFrequency: user.notificationFrequency,
      address: user.address,
      subscriptions: user.subscriptions,
      name: user.name,
      clientid: user.clientid,
      subAccount: user?.subAccount,
      image: user.image,
      emailverified: user.emailverified,
      onboardingcomplete: user.onboardingcomplete,
      privacyPolicyAccepted: user.privacyPolicyAccepted,
      termsOfUseAccepted: user.termsOfUseAccepted,
      dataPrivacyAccepted: user.dataPrivacyAccepted,
      currency: user.currency,
      countryCode: user.countryCode
    });
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!user) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }
};

const updateUserImage = async (req, res, next) => {
  const client = req.params.client;
  let user;
  try {
    user = await User.findOne({ clientid: client });
    if (!user) {
      const error = new HttpError("Invalid User", 401);
      return next(error);
    }
    // console.log(user)
    // // Resize the image using sharp
    // console.log('resize image top')
    // const resizedImageBuffer = await sharp(req.file.buffer)
    //   .resize(200, 200)
    //   .toBuffer();
    //   console.log('resize image buttom')
    // // Save the resized image to the server with the same filename as the original uploaded file
    // const imagePath = `uploads/localhost_${Date.now()}_${req.file.originalname}`;
    // await fs.promises.writeFile(imagePath, resizedImageBuffer);

    // // Save the filename to the database
    user.image = `https://guardtrolapi.alphatrol.com/${req.file.path}`;
    await user.save();
    res.status(201).json(user);
    // Handle success or error
    // ...
  } catch (error) {
    const err = new HttpError("An Error Occured" + error, 500);
    return next(err);
  }
};

const updateUserEmail = async (req, res, next) => {
  const client = req.params.client;
  const { email, phone } = req.body;
  let user;
  try {
    user = await User.findOne({ clientid: client });
    if (!user) {
      const error = new HttpError("Invalid User", 401);
      return next(error);
    }
    user.email = email;
    user.phone = phone;
    await user.save();
    res.status(201).json(user);
    // Handle success or error
    // ...
  } catch (error) {
    const err = new HttpError("An Error Occured" + error, 500);
    return next(err);
  }
};

const updateUserNotification = async (req, res, next) => {
  const userid = req?.userData?.userId;
  const { whatsappNumber, notificationFrequency } = req.body;
  let user;
  try {
    const stats = await User.findByIdAndUpdate(userid, {
      whatsappNumber: whatsappNumber,
      notificationFrequency: notificationFrequency,
    });

    if (!stats) {
      const error = new HttpError("Invalid User", 401);
      return next(error);
    }
    const user = await User.findById(userid);

    res.status(201).json(user);
  } catch (error) {
    const err = new HttpError("An Error Occured" + error, 500);
    return next(err);
  }
};

const updateUserPassword = async (req, res, next) => {
  const client = req.params.client;
  const { password, newpassword } = req.body;
  let user;
  try {
    user = await User.findOne({ clientid: client });
    if (!user) {
      const error = new HttpError("Invalid User", 401);
      return next(error);
    }

    let isValidPassword = false;

    if (null === user.password || !user.password) {
      isValidPassword = true;
    } else {
      try {
        isValidPassword = await bcrypt.compare(password, user.password);
      } catch (error) {
        const err = new HttpError("There Was An Error " + error, 500);
        return next(err);
      }
    }
    if (!isValidPassword) {
      const error = new HttpError("Incorrect Password", 401);
      return next(error);
    }
    let hashedPassword;

    try {
      hashedPassword = await bcrypt.hash(newpassword, 12);
    } catch (error) {
      const err = new HttpError(error, 500);
      return next(err);
    }

    user.password = hashedPassword;
    await user.save();
    res.status(201).json(user);
    // Handle success or error
    // ...
  } catch (error) {
    const err = new HttpError("An Error Occured" + error, 500);
    return next(err);
  }
};

const VerifyPayment = (paymentgateway, response) => {
  return new Promise((resolve, reject) => {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    const options = {
      hostname: "api.paystack.co",
      port: 443,
      path: `/transaction/verify/${response.reference}`,
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    };

    const req = https.request(options, (res) => {
      let data = "";

      res.on("data", (chunk) => {
        data += chunk;
      });

      res.on("end", () => {
        resolve(JSON.parse(data));
      });
    });

    req.on("error", (error) => {
      reject(error);
    });

    req.end();
  });
};

const Subscribe = async (req, res, next) => {
  const userid = req.params.userid;
  const { plan, response, paymentgateway } = req.body;

  let user;
  try {
    user = await User.findById(userid);
    if (!user) {
      throw new HttpError("Invalid User", 401);
    }
  } catch (error) {
    return next(new HttpError("Could Not Connect " + error, 401));
  }
  const invoiceNumber = generateInvoiceNumber();

  try {
    let newSubscription;
    let amountPaid;
    let trxref;
    let transactionid;
    let chargeAuthorization;

    if (paymentgateway === "paystack") {
      verificationResponse = await VerifyPaystackPayment(response.reference);
      amountPaid = formatNairaKobo(verificationResponse.data.amount);
      trxref = verificationResponse.data.reference;
      transactionid = verificationResponse.data.id;

      chargeAuthorization = new ChargeAuthorizationModel({
        type: paymentgateway,
        authorization: verificationResponse.data.authorization,
      });
    } else {
      verificationResponse = await VerifyFlutterwavePayment(
        response.transaction_id
      );

      chargeAuthorization = new ChargeAuthorizationModel({
        type: paymentgateway,
        authorization: verificationResponse.data,
      });

      amountPaid = formatNaira(verificationResponse.data.amount);
      trxref = verificationResponse.data.reference;
      transactionid = verificationResponse.data.id;
    }

    newSubscription = new Subscription({
      user: userid,
      plan: plan?.type,
      maxbeats: plan?.numberofbeats,
      maxextraguards: plan?.extraguards,
      charge: chargeAuthorization._id,
      totalamount: plan?.amount,
      paymentgateway: paymentgateway,
      paymentstatus: "complete",
      startsAt: Date.now(),
      transactionid: verificationResponse?.data.id,
      expiresat:
        plan?.type === "yearly"
          ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      paymentlog: verificationResponse,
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
      amount: amountPaid,
      description: `Invoice for subscription from ${
        newSubscription.startsAt
          ? formatDate(newSubscription.startsAt)
          : "Your subscription end date"
      } to ${formatDate(newSubscription.expiresat)}. This includes ${
        newSubscription.maxbeats
      } beats and ${newSubscription.maxextraguards} guards.`,
      title: "New Subscription",
      paymentgateway,
      transactionid,
      trxref,
      invoiceNumber,
    });

    await invoice.save();
    await user.save();
    await chargeAuthorization.save();

    await newSubscription.save();

    user.subscriptions.push(newSubscription);

    await user.save();

    await sendSubscriptionMail({
      name: user.name,
      subject: "Guardtrol Subscription",
      email: user.email,
      plan: plan?.type,
      startsAt: formatDateTime(newSubscription?.startsAt),
      expiresat: formatDateTime(newSubscription?.expiresat),
      date: formatDateTime(newSubscription.createdat),
      title: "Subscription Successful",
      beats: newSubscription.maxbeats,
      guards: newSubscription.maxextraguards,
      amount: `₦${formatNumberWithCommas(plan?.amount)}`,
    });

    res.status(201).json({
      message: "subscribed",
      subscription: newSubscription,
    });
  } catch (err) {
    return next(new HttpError(`Subscription failed: ${err.message}`, 401));
  }
};

const getCurrentSubscription = async (userId) => {
  try {
    // Populate user's subscriptions
    const userSubscriptions = await Subscription.find({ user: userId });

    // Find the current subscription which has not expired yet
    const currentDate = new Date();
    const currentSubscription = userSubscriptions.find(
      (subscription) => currentDate < subscription.expiresat
    );

    return currentSubscription;
  } catch (error) {
    console.error("Error fetching user subscriptions:", error);
    throw error; // Forward the error to the caller
  }
};

const getUserSubscription = async (req, res, next) => {
  const userid = req?.userData?.userId;

  let user;
  try {
    user = await User.findById(userid);
  } catch (error) {
    const err = new HttpError("Could Not Get Subscriptions " + error, 401);
    return next(err);
  }

  getCurrentSubscription(userid)
    .then((currentSubscription) => {
      if (currentSubscription) {
        res.status(200).json({
          status: true,
          subscription: currentSubscription,
        });
      } else {
        res.status(200).json({
          status: false,
        });
      }
    })
    .catch((error) => {
      const err = new HttpError("Could Not Get Subscriptions " + error, 401);
      return next(err);
    });
};

const getAllSubscription = async (req, res, next) => {
  const organizationId = req?.params?.organizationId;

  let organizationData;
  try {
    organizationData = await User.findById(organizationId);
  } catch (error) {
    const err = new HttpError("Could Not Get Subscriptions " + error, 401);
    return next(err);
  }

  const userSubscriptions = await Subscription.find({
    user: organizationId,
  });

  res.status(200).json({
    status: true,
    subscriptions: userSubscriptions,
  });
};

const verifyEmail = async (req, res, next) => {
  const userid = req.params.userid;
  const { code } = req.body;
  let user;
  try {
    user = await User.findById(userid);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!user) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }

  if (code != user.temporarycode) {
    const error = new HttpError("invalid code provided", 401);
    return next(error);
  }

  user.temporarycode = null;
  user.emailverified = true;

  await user.save();
  await sendNotificationMail({
    email: user.email,
    name: user.name,
    header: "Account Verification Successful!",
    subject: "Your Email has been verified",
    message1: `Congratulation! Your account is now active and you can login to your account.`,
    title: "Account Verification Successful",
  });
  res.status(201).json({ message: "Email Verification Successful" });
};

const generate6DigitCode = () => {
  return Math.floor(Math.random() * 900000) + 100000;
};

const checkVerifyEmail = async (req, res, next) => {
  const userid = req.params.userid;
  let user;
  try {
    user = await User.findById(userid);
  } catch (error) {
    const err = new HttpError("Could Not Connect " + error, 401);
    return next(err);
  }
  if (!user) {
    const error = new HttpError("Invalid User", 401);
    return next(error);
  }
  if (!user.emailverified) {
    const code = generate6DigitCode();
    user.temporarycode = code;
    await user.save();
    await sendVerificationMail({
      email: user.email,
      code: user.temporarycode,
      name: user.name,
    });
  }
  res.status(201).json({ isverified: user.emailverified });
};

const forgotPassword = async (req, res, next) => {
  const { email } = req.body;
  let user;
  try {
    user = await User.findOne({ email: email });
    if (!user) {
      const error = new HttpError(
        "No User Found For The Provided Email Address",
        401
      );
      return next(error);
    }

    let resetToken;
    resetToken = crypto.randomBytes(20).toString("hex");

    const resetTokenExpiration = Date.now() + 3600000;

    user.resetToken = resetToken;
    user.resetTokenExpiration = resetTokenExpiration;
    await user.save();

    await sendPasswordResetLink({
      email: user.email,
      name: user.name,
      token: user.resetToken,
    });

    res
      .status(200)
      .json({ message: "Reset Token Generated. Check Your Email." });
  } catch (error) {
    const err = new HttpError(error, 401);
    return next(err);
  }
};

const resetPassword = async (req, res, next) => {
  const { resetToken, password } = req.body;
  let user;
  try {
    // Find user by reset token
    user = await User.findOne({ resetToken: resetToken });

    if (!user) {
      const error = new HttpError("Invalid Or Expired Reset Link", 400);
      return next(error);
    }

    // Check if reset token has expired
    if (user.resetTokenExpiration < Date.now()) {
      const error = new HttpError(
        "This Reset Link Has Expired Request a New One",
        400
      );
      return next(error);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Reset password
    user.password = hashedPassword;
    user.resetToken = null;
    user.resetTokenExpiration = null;
    await user.save();
    await sendNotificationMail({
      email: user.email,
      name: user.name,
      header: "Password Reset Successful!",
      subject: "Your Account Password has been Changed",
      message1:
        "You have successfully created a new password for your Guardtrol Account",
      message2: `If you did not request this action please contact us immediately`,
      title: "Account Password Changed",
    });

    res.status(200).json({ message: "Password Reset Successful" });
  } catch (err) {
    const error = new HttpError(err, 401);
    return next(error);
  }
};

const updatePrivacySettings = async (req, res, next) => {
  const { privacyPolicyAccepted, termsOfUseAccepted, dataPrivacyAccepted } = req.body;
  const userId = req.userData.userId; // This comes from the auth middleware

  try {
    const user = await User.findById(userId);
    
    if (!user) {
      return next(new HttpError('User not found', 404));
    }

    user.privacyPolicyAccepted = privacyPolicyAccepted;
    user.termsOfUseAccepted = termsOfUseAccepted;
    user.dataPrivacyAccepted = dataPrivacyAccepted;

    await user.save();

    res.status(200).json({
      message: 'Privacy settings updated successfully',
      privacyPolicyAccepted: user.privacyPolicyAccepted,
      termsOfUseAccepted: user.termsOfUseAccepted,
      dataPrivacyAccepted: user.dataPrivacyAccepted
    });
  } catch (error) {
    console.error('Failed to update privacy settings:', error);
    return next(new HttpError('Failed to update privacy settings', 500));
  }
};

module.exports = {
  SignUp,
  SignIn,
  GoogleSignUp,
  GoogleSignIn,
  FinishOnboarding,
  getUser,
  updateUserImage,
  updateUserEmail,
  updateUserPassword,
  updateUserNotification,
  Subscribe,
  getUserSubscription,
  getAllSubscription,
  verifyEmail,
  checkVerifyEmail,
  forgotPassword,
  resetPassword,
  updatePrivacySettings
};
