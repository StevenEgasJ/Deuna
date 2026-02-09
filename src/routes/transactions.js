import express from "express";
import Transaction from "../models/Transaction.js";
import Account from "../models/Account.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const {
      type,
      status,
      accountId,
      customerId,
      from,
      to,
      minAmount,
      maxAmount,
      search
    } = req.query;

    const query = {};

    if (type) query.type = type;
    if (status) query.status = status;

    if (accountId) {
      query.$or = [{ fromAccountId: accountId }, { toAccountId: accountId }];
    }

    if (customerId) {
      const accounts = await Account.find({ customerId }).select("_id");
      const accountIds = accounts.map((acc) => acc._id);
      query.$or = [{ fromAccountId: { $in: accountIds } }, { toAccountId: { $in: accountIds } }];
    }

    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to);
    }

    if (minAmount || maxAmount) {
      query.amount = {};
      if (minAmount) query.amount.$gte = Number(minAmount);
      if (maxAmount) query.amount.$lte = Number(maxAmount);
    }

    if (search) {
      query.reference = { $regex: search, $options: "i" };
    }

    const transactions = await Transaction.find(query)
      .limit(100)
      .sort({ createdAt: -1 });

    res.json(transactions);
  } catch (err) {
    next(err);
  }
});

export default router;
