const { format } = require("date-fns");
const express = require("express");
const { v4: uuidv4 } = require("uuid");

const formatNumberWithCommas = (number) => {
  return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

const formatNairaKobo = (amount) => {
  // Convert to string and add commas for thousands
  return `₦${(amount / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
};

const generateUniqueReference = () => {
  return `TX-${Date.now()}-${uuidv4()}`;
};

// Usage
// const formatNaira = (amount) => {
//   // Convert to string and add commas for thousands
//   return `₦${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
// };
const formatNaira = (amount) => {
  // Ensure amount is a valid number
  const num = Number(amount);
  if (isNaN(num)) return "Invalid amount"; // Handle invalid inputs

  return `${num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
};
const handleFormatDate = (date) => {
  return `${format(new Date(date), "EEE-dd-MMM-yyyy, HH:mm:ss")}`;
};

const generateInvoiceNumber = () => {
  const prefix = "GT";

  const randomNumber = Math.floor(10000000 + Math.random() * 90000000);

  const paddedNumber = randomNumber.toString().padEnd(8, "0");
  const invoiceNumber = `${prefix}${paddedNumber}`;

  return invoiceNumber;
};

const subscriptionPeriod = {
  monthly: 1,
  quarterly: 3,
  biannually: 6,
  annually: 12,
};

const calculateNewExpirationDate = (startsDate, planType) => {
  const monthsToAdd = subscriptionPeriod[planType];

  if (!monthsToAdd) {
    throw new Error("Invalid plan type");
  }

  const newExpirationDate = new Date(startsDate);

  newExpirationDate.setMonth(newExpirationDate.getMonth() + monthsToAdd);

  return newExpirationDate;
};

const generateTransactionReference = () => {
  const prefix = "GTRN_REF";
  const randomNumber = Math.floor(10000000 + Math.random() * 90000000);
  const paddedNumber = randomNumber.toString().padEnd(8, "0");

  const transactionReference = `${prefix}${paddedNumber}`;

  return transactionReference;
};

const generateTicketNumber = () => {
  const prefix = "TK";

  const randomNumber = Math.floor(10000000 + Math.random() * 90000000);

  const paddedNumber = randomNumber.toString().padEnd(8, "0");
  const ticketNumber = `${prefix}${paddedNumber}`;

  return ticketNumber;
};

module.exports = {
  formatNumberWithCommas,
  handleFormatDate,
  generateInvoiceNumber,
  generateUniqueReference,
  generateTicketNumber,
  formatNairaKobo,
  generateTransactionReference,
  calculateNewExpirationDate,
  formatNaira,
};
