export interface Task {
  id: string;
  type: string;
  status: "pending" | "processing" | "completed" | "failed";
  attempts: number;
  result?: string;
  createdAt: string;
};