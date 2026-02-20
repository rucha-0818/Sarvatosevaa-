import express from "express";
import { getActiveAdBanners } from "../controllers/adBannerController.js";

const router = express.Router();

router.get("/", getActiveAdBanners);

export default router;
