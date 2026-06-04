import Redis from "ioredis";
import { v4 as uuidv4 } from "uuid";
import type { Task } from "../globalTypes.ts";
import { tasksDB } from "../config/db.ts";
import { taskQueue } from "../Queues/TaskQueue.ts";

const redisClient = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
);

export const createTask = async (req, res) => {
  const idempotencyKey = req.headers["idempotency-key"] as string;
  if (idempotencyKey) {
    const cachedTask = await redisClient.get(`idemp:${idempotencyKey}`);
    if (cachedTask) {
      return res.status(200).json(JSON.parse(cachedTask));
    }
  }
  const { type } = req.body;
  const taskId = uuidv4();

  const newTask: Task = {
    id: taskId,
    type: type || "default",
    status: "pending",
    attempts: 0,
    createdAt: new Date().toISOString(),
  };

  tasksDB.set(taskId, newTask);

  await taskQueue.add("process-task", newTask, {
    jobId: taskId,
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
  });

  if (idempotencyKey) {
    await redisClient.set(
      `idemp:${idempotencyKey}`,
      JSON.stringify(newTask),
      "EX",
      86400,
    ); // 24hr cache for idempotency
  }

  res.status(201).json(newTask);
};

export const task = async (req, res) => {
  const { id } = req.params;
  const cachedStatus = await redisClient.get(`task:${id}`);
  if (cachedStatus) {
    return res.status(200).json(JSON.parse(cachedStatus));
  }

  const task = tasksDB.get(id);
  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  await redisClient.setex(`task:${id}`, 30, JSON.stringify(task));

  res.status(200).json(task);
};

export const tasks = async (req, res) => {
  const allTasks = Array.from(tasksDB.values());
  res.status(200).json(allTasks);
};
