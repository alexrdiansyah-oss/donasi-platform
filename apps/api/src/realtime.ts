import { Server } from "socket.io";
import { Server as HttpServer } from "http";

let io: Server;

export function initRealtime(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  io.on("connection", (socket) => {
    // Overlay OBS join room sesuai token unik halaman kreator (bukan username, supaya tidak mudah ditebak)
    socket.on("join_overlay", (token: string) => {
      socket.join(`overlay:${token}`);
    });
  });

  return io;
}

export function getIO() {
  if (!io) throw new Error("Socket.IO belum diinisialisasi");
  return io;
}
