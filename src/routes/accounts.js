import express from "express";
import Account from "../models/Account.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const customerId = req.query.customerId;
    const query = customerId ? { customerId } : {};
    const accounts = await Account.find(query).limit(50).sort({ createdAt: -1 });
    res.json(accounts);
  } catch (err) {
    next(err);
  }
});

export default router;
