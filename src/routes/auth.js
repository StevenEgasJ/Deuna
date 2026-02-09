import express from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { customAlphabet } from "nanoid";
import Customer from "../models/Customer.js";
import Account from "../models/Account.js";
import PaymentIdentifier from "../models/PaymentIdentifier.js";

const router = express.Router();
const accountNumberGen = customAlphabet("0123456789", 10);

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  documentId: z.string().min(6),
  password: z.string().min(6),
  alias: z.string().min(3).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

router.post("/register", async (req, res, next) => {
  try {
    const payload = registerSchema.parse(req.body);
    const existing = await Customer.findOne({
      $or: [{ email: payload.email }, { documentId: payload.documentId }]
    });
    if (existing) {
      return res.status(409).json({ error: "Cliente ya registrado" });
    }

    const identifierValues = [payload.phone];
    if (payload.alias) identifierValues.push(payload.alias);
    const identifierExists = await PaymentIdentifier.findOne({
      value: { $in: identifierValues }
    });
    if (identifierExists) {
      return res.status(409).json({ error: "Identificador ya registrado" });
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);
    const customer = await Customer.create({
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      documentId: payload.documentId,
      passwordHash,
      status: "ACTIVE"
    });

    const account = await Account.create({
      customerId: customer._id,
      number: accountNumberGen(),
      type: "SAVINGS",
      balance: 0,
      currency: "USD",
      status: "ACTIVE",
      limits: { dailyTransferLimit: 500, dailyTransferUsed: 0, dailyTransferDate: "" }
    });

    const identifiers = [
      {
        customerId: customer._id,
        accountId: account._id,
        type: "PHONE",
        value: payload.phone,
        status: "ACTIVE"
      }
    ];

    if (payload.alias) {
      identifiers.push({
        customerId: customer._id,
        accountId: account._id,
        type: "ALIAS",
        value: payload.alias,
        status: "ACTIVE"
      });
    }

    await PaymentIdentifier.insertMany(identifiers);

    res.status(201).json({
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        documentId: customer.documentId,
        status: customer.status
      },
      accounts: [account],
      identifiers
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const payload = loginSchema.parse(req.body);
    const customer = await Customer.findOne({ email: payload.email });
    if (!customer) {
      return res.status(401).json({ error: "Credenciales invalidas" });
    }

    const isValid = await bcrypt.compare(payload.password, customer.passwordHash || "");
    if (!isValid) {
      return res.status(401).json({ error: "Credenciales invalidas" });
    }

    const accounts = await Account.find({ customerId: customer._id });
    const identifiers = await PaymentIdentifier.find({ customerId: customer._id });

    res.json({
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        documentId: customer.documentId,
        status: customer.status
      },
      accounts,
      identifiers
    });
  } catch (err) {
    next(err);
  }
});

export default router;
