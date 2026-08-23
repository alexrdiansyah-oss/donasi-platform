import "dotenv/config";
import { createServer } from "http";
import { app } from "./app";
import { initRealtime } from "./realtime";

const PORT = process.env.PORT || 4000;

const httpServer = createServer(app);
initRealtime(httpServer);

httpServer.listen(PORT, () => {
  console.log(`API donasi jalan di http://localhost:${PORT}`);
});
