const { Server } = require("socket.io");

function setupChat(server) {
  const allowedOrigins = (process.env.SOCKET_CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const io = new Server(server, { cors: { origin: allowedOrigins } });

  io.on("connection", (socket)=> {
    socket.on("message", (text, acknowledge)=>{
      if(typeof text !== "string" || !text.trim() || text.trim().length > 3000) {
        const error = "Message must not be empty and must be 3000 characters or fewer.";
        if (typeof acknowledge === "function") {
          acknowledge({ success: false, error });
        } else {
          socket.emit("message:error", { error });
        }
        return;
      }

      const message = {
        text: text.trim(),
        senderId: socket.id,
        sentAt: new Date().toISOString()
      };

      io.emit("message", message);
      if (typeof acknowledge === "function") {
        acknowledge({ success: true, message });
      }
    });
  });

  return io;
}
module.exports = setupChat;

