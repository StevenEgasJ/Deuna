import express from "express";
import Customer from "../models/Customer.js";

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const search = req.query.search || "";
    const query = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { documentId: { $regex: search, $options: "i" } }
          ]
        }
      : {};

    const customers = await Customer.find(query).limit(50).sort({ createdAt: -1 });
    res.json(customers);
  } catch (err) {
    next(err);
  }
});

export default router;
