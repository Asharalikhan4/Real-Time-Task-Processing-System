import { Router } from "express";
import { createTask, task, tasks } from "../controllers/TaskControllers.ts";

const router = Router();

router.post("/task", createTask);
router.get("/tasks", tasks);
router.get("/task/:id", task);
router.get("/test", (req, res) => {
  return res.status(200).json({
    "Suceess": "True"
  })
})

export default router; 