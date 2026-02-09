import express from "express";
import { z } from "zod";
import PaymentIdentifier from "../models/PaymentIdentifier.js";
import { createTopup } from "../services/transactionService.js";

const router = express.Router();

const topupSchema = z.object({
  toAccountId: z.string().optional(),
  identificador: z
    .object({
      type: z.enum(["ALIAS", "PHONE", "QR", "TOKEN"]),
      value: z.string().min(3)
    })
    .optional(),
  amount: z.number().positive(),
  reference: z.string().optional(),
  trace: z
    .object({
      createdBy: z.string().optional(),
      channel: z.string().optional(),
      ip: z.string().optional(),
      device: z.string().optional()
    })
    .optional()
});

router.post("/", async (req, res, next) => {
  try {
    const payload = topupSchema.parse(req.body);
    if (!payload.toAccountId && !payload.identificador) {
      return res.status(400).json({ error: "Destination required" });
    }

    let resolvedAccountId = payload.toAccountId || null;
    if (!resolvedAccountId && payload.identificador) {
      const identifier = await PaymentIdentifier.findOne({
        type: payload.identificador.type,
        value: payload.identificador.value,
        status: "ACTIVE"
      }).select("accountId");
      if (!identifier) {
        return res.status(404).json({ error: "Identifier not found" });
      }
      resolvedAccountId = identifier.accountId.toString();
    }

    const tx = await createTopup({
      toAccountId: resolvedAccountId,
      amount: payload.amount,
      reference: payload.reference || "",
      trace: payload.trace || { createdBy: "api", channel: "deuna" }
    });
    res.status(201).json(tx);
  } catch (err) {
    next(err);
  }
});

export default router;
