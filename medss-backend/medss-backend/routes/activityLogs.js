import express from "express";
import { getActivityLogs, addActivityLog } from "../controllers/activityLogsController.js";

const router = express.Router();

router.get("/", getActivityLogs);
router.post("/", addActivityLog);

export default router;
