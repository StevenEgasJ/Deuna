import mongoose from "mongoose";

const cardSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    brand: { type: String, enum: ["VISA", "MASTERCARD"], required: true },
    last4: { type: String, required: true },
    status: { type: String, enum: ["ACTIVE", "BLOCKED"], default: "ACTIVE" }
  },
  { timestamps: true, collection: "tarjetas" }
);

export default mongoose.model("Card", cardSchema);
