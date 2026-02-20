const router = require("express").Router();
const Pharmacist = require("../models/Pharmacist");
const DeliveryBoy = require("../models/DeliveryBoy");
const User = require("../models/User");

// -------------------- PHARMACISTS --------------------

router.get("/pharmacists", async (req, res) => {
  const list = await Pharmacist.find();
  res.json(list);
});

router.post("/pharmacists", async (req, res) => {
  const { name, email, phone, area } = req.body;
  await Pharmacist.create({ name, email, phone, area });
  res.json({ success: true });
});

// -------------------- DELIVERY BOYS --------------------

router.get("/delivery-boys", async (req, res) => {
  const list = await DeliveryBoy.find();
  res.json(list);
});

router.post("/delivery-boys", async (req, res) => {
  const { name, phone, area } = req.body;
  await DeliveryBoy.create({ name, phone, area });
  res.json({ success: true });
});

// -------------------- USERS --------------------

router.get("/users", async (req, res) => {
  const users = await User.find().select("name email phone area");
  res.json(users);
});

module.exports = router;
