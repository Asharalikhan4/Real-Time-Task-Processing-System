import { Queue, Worker, QueueEvents } from "bullmq";
import Redis from "ioredis";
import { tasksDB } from "../config/db.ts";

const redisConnection = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379", {
    maxRetriesPerRequest: null
  }
);

export const taskQueue = new Queue("task-queue", {
  connection: redisConnection,
});
export const taskQueueEvents = new QueueEvents("task-queue", {
  connection: redisConnection,
});

// Initializing Worker
export const worker = new Worker(
  "task-queue",
  async (job) => {
    const task = tasksDB.get(job.id!);
    // Updating state to processing
    if (task) {
      task.status = "processing";
      task.attempts += 1;
      tasksDB.set(task.id, task);
    }

    // Simulating 2-5 sec background processing delay
    const delay = Math.floor(Math.random() * 3000) + 2000;
    await new Promise((resolve) => setTimeout(resolve, delay));

    // Simulating ~30% random failure
    if (Math.random() < 0.3) {
      throw new Error("Simulated random task failure");
    }

    return { message: `Task ${job.id} processed successfully.` };
  },
  { connection: redisConnection },
);

worker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed with error: ${err.message}`);
  const task = tasksDB.get(job!.id!);
  if (task) {
    task.status = "failed";
    tasksDB.set(task.id, task);
  }
});

worker.on("completed", (job, result) => {
  const task = tasksDB.get(job.id!);
  if (task) {
    task.status = "completed";
    task.result = result.message;
    tasksDB.set(task.id, task);
  }
});
