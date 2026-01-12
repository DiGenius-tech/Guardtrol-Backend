const https = require("https");
const HttpError = require("../models/error-model");
const axios = require("axios");

exports.VerifyPaystackPayment = (reference) => {
  try {
    return new Promise((resolve, reject) => {
      const secretKey = process.env.PAYSTACK_SECRET_KEY;
      const options = {
        hostname: "api.paystack.co",
        port: 443,
        path: `/transaction/verify/${reference}`,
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
  } catch (error) {
    console.log(error);
    throw new HttpError("Payment verification failed", 401);
  }
};

exports.RetryPaystackRenewal = async (subscription) => {
  try {
    const options = {
      method: "POST",
      url: "https://api.paystack.co/transaction/charge_authorization",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      data: {
        email: subscription.user.email,
        amount: subscription.totalamount * 100, // in kobo
        authorization_code:
          subscription.charge.authorization.authorization_code,
      },
    };

    const response = await axios(options);
    return response.data;
  } catch (error) {
    return { status: "failed", error: error.message };
  }
};
