import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    number: { type: String, required: true, unique: true },
    type: { type: String, enum: ["CHECKING", "SAVINGS"], default: "CHECKING" },
    balance: { type: Number, required: true, default: 0 },
    currency: { type: String, default: "USD" },
    status: { type: String, enum: ["ACTIVE", "BLOCKED"], default: "ACTIVE" },
    limits: {
      dailyTransferLimit: { type: Number, default: 0 },
      dailyTransferUsed: { type: Number, default: 0 },
      dailyTransferDate: { type: String, default: "" }
    }
  },
  { timestamps: true, collection: "cuentas" }
);

export default mongoose.model("Account", accountSchema);
