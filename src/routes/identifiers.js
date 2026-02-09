import express from "express";
import { z } from "zod";
import PaymentIdentifier from "../models/PaymentIdentifier.js";

const router = express.Router();

const linkSchema = z.object({
  customerId: z.string().min(1),
  accountId: z.string().min(1),
  type: z.enum(["ALIAS", "PHONE", "QR", "TOKEN"]),
  value: z.string().min(3)
});

router.get("/", async (req, res, next) => {
  try {
    const customerId = req.query.customerId;
    const query = customerId ? { customerId } : {};
    const identifiers = await PaymentIdentifier.find(query).limit(50).sort({ createdAt: -1 });
    res.json(identifiers);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const payload = linkSchema.parse(req.body);
    const existing = await PaymentIdentifier.findOne({ value: payload.value });
    if (existing) {
      return res.status(409).json({ error: "Identifier already linked" });
    }

    const identifier = await PaymentIdentifier.create(payload);
    res.status(201).json(identifier);
  } catch (err) {
    next(err);
  }
});

export default router;
