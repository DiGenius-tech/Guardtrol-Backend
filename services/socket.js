const { Server } = require("socket.io");

let io;

exports.initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // Update with your allowed origins
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    socket.on("join", (userId) => {
      console.log(`User ${userId} joined`);
      socket.join(userId);
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });
};

exports.getIo = () => io;

exports.notifyUser = (userId, event, data) => {
  const io = module.exports.getIo();
  if (io) {
    console.log(
      `Emitting event '${event}' to user '${userId}' with data:`,
      data
    );
    io.to(userId).emit(event, data);
  }
};

exports.notifyAll = (event, data) => {
  const io = module.exports.getIo();
  if (io) {
    console.log(`Emitting event '${event}' to all clients with data:`, data);
    io.emit(event, data);
  }
};
