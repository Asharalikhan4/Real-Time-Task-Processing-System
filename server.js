import express from "express";
import http from "http";
import { Server } from "socket.io";
import TaskRoutes from "./src/routes/TaskRoutes.ts";
import { taskQueueEvents } from "./src/Queues/TaskQueue.ts";
import Redis from "ioredis";
import { tasksDB } from "./src/config/db.ts";

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

console.log("Task DB", tasksDB)
app.use(express.json());
app.use("/api", TaskRoutes);

app.get("/redis-check", async (req, res) => {
  const reply = await redis.ping();
  return res.status(200).json({ redis: reply })
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.on("disconnect", () => console.log("Client disconnected:", socket.id));
});

// Broadcast Queue events to all connected clients
taskQueueEvents.on("active", ({ jobId }) => {
  io.emit("task_update", tasksDB.get(jobId));
});

taskQueueEvents.on("completed", ({ jobId }) => {
  io.emit("task_update", tasksDB.get(jobId));
});

taskQueueEvents.on("failed", ({ jobId }) => {
  io.emit("task_update", tasksDB.get(jobId));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
