const bodyParser = require("body-parser");
const express = require("express");
const fs = require("fs");

const beatRoutes = require("./routers/BeatRoutes");
const breakRoutes = require("./routers/breaksRoutes");
const guardRoutes = require("./routers/GuardRoutes");
const mobileRoutes = require("./routers/mobile_routes");
const { default: mongoose } = require("mongoose");
const cors = require("cors");
const { rootRouter } = require("./routers/rootRouter");
const { rootRouter_SUPPORT } = require("./routers/support/supportRouter");
const OrganizationUsersRoutes = require("./routers/OrganizationUsersRoutes");
const { loadPartials } = require("./Emails/partials");

const cronNotificationService = require("./cron-jobs/notifications-service");
const cronSubscriptionService = require("./cron-jobs/subscription-service");
const cronBeatService = require("./cron-jobs/beat-service");
const cronModificationService = require("./cron-jobs/modification-services");
const cronVerifyPaymentService = require("./cron-jobs/verify-payment-service");

const { NotFoundError, errorHandler } = require("./Utils/errors");
const http = require("http");
const { initializeSocket } = require("./services/socket");

require("dotenv").config();
loadPartials();
const app = express();

const whitelist = [
  "http://localhost:3001",
  "http://localhost:3002",
  "http://localhost:3001/",
  "http://localhost:5173",
  "http://localhost:5175",
  "https://guardtrolsupport.alphatrol.com",
  "http://localhost:5174",
  "http://localhost:3000",
  "http://localhost:3000/",
  "https://guardtrol.alphatrol.com",
  "https://guardtrol.alphatrol.com/",
  "https://guardtroltest.alphatrol.com/",
  "https://guardtroltest.alphatrol.com",
  "https://guardtroltestapi.alphatrol.com",
  "https://guardtroltestapi.alphatrol.com/",
];

const corsOptions = {
  origin: (origin, callback) => {
    if (whitelist.includes(origin) || !origin) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
};
// const corsOptions = {
//   origin: "*",
//   credentials: true,
// };

// const MONGO_URL = {
//   LIVE: "mongodb+srv://guardtrolrootuser:SHQdbU3CFvuVHqm@maincluster.p7xhrjt.mongodb.net/guardtroldb?retryWrites=true&w=majority&appName=MainCluster",
//   LOCAL: "mongodb://localhost:27017/guardtrol",
//   STAGING:
//     "mongodb+srv://guardtrol:8XieP5DPyELyj75i@cluster0.qphub7h.mongodb.net/guardtroldb?retryWrites=true&w=majority&appName=Cluster0",
// };

app.use(cors(corsOptions));

app.use(bodyParser.json());

app.get("/", (req, res, next) => {
  res.send("Guardtol api running");
});

app.use("/support-api", rootRouter_SUPPORT);
app.use("/api", rootRouter);
app.use("/Emails", express.static("Emails"));
app.use("/uploads/", express.static("uploads/"));
app.use("/uploads/images/", express.static("uploads/images"));
app.use("/uploads/users/profiles/", express.static("uploads/users/profiles"));
app.use("/uploads/guards/profiles", express.static("uploads/guards/profiles"));
app.use("uploads/beats/points", express.static("uploads/beats/points"));
app.use("uploads/beats", express.static("uploads/beats"));

app.use("/api/beat", beatRoutes);
app.use("/api/guard", guardRoutes);

app.use("/api/mobile", mobileRoutes);
app.use("/api/breaks", breakRoutes);
app.use("/api/organization-users", OrganizationUsersRoutes);

app.use((req, res, next) => {
  next(new NotFoundError("Endpoint not found"));
});

// Global error handler
app.use(errorHandler);
const server = http.createServer(app);

mongoose
  .connect(process.env.MONGO_URL)
  .then(() => {
    console.log("connected");
    console.log(process.env.MONGO_URL);

    initializeSocket(server);

    server.listen(5001, "0.0.0.0");
  })
  .catch((err) => {
    console.log("Error in connecting to the database", err);
  });
