require("dotenv").config();
const axios = require("axios");
const HttpError = require("../models/error-model");
const Flutterwave = require("flutterwave-node-v3");
const { generateTransactionReference } = require("./Functions");
// const axiosRetry = require("axios-retry");

// axiosRetry(axios, { retries: 6 });
 
const flw = new Flutterwave(
  process.env.FLUTTERWAVE_PUBLICKEY,
  process.env.FLUTTERWAVE_SECRET_KEY
);

// exports.VerifyFlutterwavePayment = async (transactionId) => {
//   try {
//     if (!transactionId) {
//       throw new HttpError("Transaction ID is required", 400);
//     }

//     const response = await flw.Transaction.verify({ id: transactionId });
    
//     if (!response || !response.data) {
//       throw new HttpError("Invalid response from Flutterwave", 500);
//     }

//     if (response.data.status === "successful") {
//       return response;
//     }

//     throw new HttpError("Payment verification failed", 401);
//   } catch (error) {
//     console.error("Flutterwave verification error:", error?.response?.data || error.message);
//     throw new HttpError(error?.response?.data?.message || "Payment verification failed", error?.response?.status || 401);
//   }
// };

exports.VerifyFlutterwavePayment = async (transactionId) => {
  try {
    if (!transactionId) {
      throw new HttpError("Transaction ID is required", 400);
    }

    console.log(`Verifying Flutterwave transaction: ${transactionId}`);

    const response = await axios.get(
      `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      }
    );
    console.log("Flutterwave verification response:", response.data);

    // if (!response?.data?.data) {
    //   throw new HttpError("Invalid response from Flutterwave", 500);
    // }

    
    return response;
  

    //throw new HttpError("Payment verification failed", 401);
  } catch (error) {
    console.error("Flutterwave verification error:", error?.response?.data || error.message);
    throw new HttpError(
      error?.response?.data?.message || "Payment verification failed",
      error?.response?.status || 401
    );
  }
};

exports.RetryFlutterwaveRenewal = async (subscription) => {
  try {
    console.log(subscription.charge.authorization.card);
    const details = {
      token: subscription.charge.authorization.card.token,
      currency: "NGN",
      country: "NG",
      amount: subscription.totalamount,
      email: subscription.user.email,
      tx_ref: generateTransactionReference(),
      narration: "Payment for Guardtrol renewal",
    };

    console.log(details);
    const res = await flw.Tokenized.charge(details);
    console.log("res:", res);
    return res.data;
  } catch (error) {
    console.log(error);
    return { status: "failed", error: error.message };
  }
};

exports.initiateFlutterwavePayment = async ({
  email,
  totalamount,
  tx_ref,
  description,
  isOnboard,
  currency
}) => {
  try {
    const paymentData = {
      tx_ref,
      amount: totalamount,
      currency: currency||"NGN",
      redirect_url: isOnboard
        ? `${process.env.APP_BASE_URL}/onboarding/membership/checkout?paymentGateway=flutterwave`
        : `${process.env.APP_BASE_URL}/client/settings/verify-payment?paymentGateway=flutterwave`,
      customer: {
        email: email,
      },
      customizations: {
        title: "Subscription Payment",
        description,
      },
    };

    const res = await axios
      .post("https://api.flutterwave.com/v3/payments", paymentData, {
        headers: {
          Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
        },
        timeout: 60000,
      })
      .then((response) => response.data.data.link);

    console.log(res);
    return res;
  } catch (error) {
    console.log(error);
    return error;
  }
};

exports.initiatePaystackPayment = async ({
  email,
  totalamount,
  tx_ref,
  description,
  isOnboard,
}) => {
  try {
    const paymentData = {
      email: email,
      amount: totalamount * 100, // Amount in kobo for Paystack
      currency: "NGN",
      reference: tx_ref,
      callback_url: isOnboard
        ? `${process.env.APP_BASE_URL}/onboarding/membership/checkout?paymentGateway=paystack`
        : `${process.env.APP_BASE_URL}/client/settings/verify-payment?paymentGateway=paystack`,
      // callback_url: `${process.env.APP_BASE_URL}/client/settings/verify-payment?paymentGateway=paystack`,
    };

    return await axios
      .post("https://api.paystack.co/transaction/initialize", paymentData, {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      })
      .then((response) => response.data.data.authorization_url);
  } catch (error) {
    console.error("Error creating paystack subscription:", error);
    console.log(error);
    return error;
  }
};
