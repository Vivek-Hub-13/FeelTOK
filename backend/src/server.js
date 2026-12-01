import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { createServer } from "node:http";
import { attachGroupRealtime } from "./socket.js";

const PORT = process.env.PORT || 5000;

// Start backend server
const startServer = async () => {
    try {
        await connectDB();

        const server = createServer(app);
        attachGroupRealtime(server, app);
        server.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
};

startServer();
