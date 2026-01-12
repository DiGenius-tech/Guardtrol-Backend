const { transporter } = require("../Emails/EmailController");
const BeatModel = require("../models/BeatModel");
const UserModel = require("../models/user-model");

const generateChartImage = async (chartOptions) => {
  const width = 400; // Width of the chart
  const height = 400; // Height of the chart
  const chartCallback = (ChartJS) => {
    ChartJS.defaults.global.defaultFontSize = 16;
  };

  const canvasRenderService = new CanvasRenderService(
    width,
    height,
    chartCallback
  );

  const image = await canvasRenderService.renderToBuffer(chartOptions);

  return `data:image/png;base64,${image.toString("base64")}`;
};

const generateMonthlyReportEmail = async (userId) => {
  const beats = await BeatModel.find({ user: userId });

  const totalBeats = beats.length || 0;
  const activeBeats = beats.filter((beat) => beat.isactive).length || 0;
  const inactiveBeats = beats.filter((beat) => !beat.isactive).length || 0;

  const htmlContent = `
      <html>
      <body>
        <h2>Monthly Report</h2>
        <h3>Key Metrics</h3>
        <p>Total Beats: ${totalBeats}</p>
        <p>Active Beats: ${activeBeats}</p>
        <p>Inactive Beats: ${inactiveBeats}</p>
  
        <h3>Charts and Visuals</h3>
  
        <h3>Beat Details</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
              <th>Address</th>
              <th>Guards Assigned</th>
            </tr>
          </thead>
          <tbody>
            ${beats
              .map(
                (beat) => `
              <tr>
                <td>${beat.name}</td>
                <td>${beat.isactive ? "Active" : "Inactive"}</td>
                <td>${beat.address}</td>
                <td>${beat.guards.length}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </body>
      </html>
    `;

  return htmlContent;
};

const sendMonthlyReportEmail = async () => {
  try {
    const users = await UserModel.find();

    await users.forEach(async (user) => {
      const htmlContent = await generateMonthlyReportEmail(user._id);

      const mailOptions = {
        from: "noreply@alphatrol.com",
        to: user.email,
        subject: "Monthly Report",
        html: htmlContent,
      };

      transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
          return console.error(error);
        }

        console.log("Message sent: %s", info.response);
        return true;
      });
    });
  } catch (error) {
    console.error("Error sending monthly report email:", error);
  }
};

module.exports.sendMonthlyReportEmail = sendMonthlyReportEmail;
