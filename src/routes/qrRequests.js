import express from "express";
import { z } from "zod";
import { nanoid } from "nanoid";
import QrRequest from "../models/QrRequest.js";
import { createQrRequest, payQrRequest } from "../services/transactionService.js";

const router = express.Router();

const createSchema = z.object({
  merchantCustomerId: z.string().min(1),
  accountId: z.string().min(1),
  amount: z.number().positive(),
  currency: z.string().optional(),
  reference: z.string().optional(),
  expiresInMinutes: z.number().int().positive().optional()
});

const paySchema = z.object({
  payerAccountId: z.string().min(1),
  trace: z
    .object({
      createdBy: z.string().optional(),
      channel: z.string().optional(),
      ip: z.string().optional(),
      device: z.string().optional()
    })
    .optional()
});

router.get("/", async (req, res, next) => {
  try {
    const status = req.query.status;
    const query = status ? { status } : {};
    const requests = await QrRequest.find(query).limit(50).sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const payload = createSchema.parse(req.body);
    const expiresIn = payload.expiresInMinutes || Number(process.env.CRON_EXPIRE_MINUTES || 15);
    const expiresAt = new Date(Date.now() + expiresIn * 60 * 1000);
    const token = nanoid(12);

    const qr = await createQrRequest({
      merchantCustomerId: payload.merchantCustomerId,
      accountId: payload.accountId,
      amount: payload.amount,
      currency: payload.currency || "USD",
      reference: payload.reference || "",
      expiresAt,
      token
    });

    res.status(201).json(qr);
  } catch (err) {
    next(err);
  }
});

router.post("/:id/pay", async (req, res, next) => {
  try {
    const payload = paySchema.parse(req.body);
    const tx = await payQrRequest({
      qrId: req.params.id,
      payerAccountId: payload.payerAccountId,
      trace: payload.trace || { createdBy: "api", channel: "deuna" }
    });
    res.status(201).json(tx);
  } catch (err) {
    next(err);
  }
});

export default router;
