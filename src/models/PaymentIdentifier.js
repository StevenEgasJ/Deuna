import mongoose from "mongoose";

const paymentIdentifierSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    type: { type: String, enum: ["ALIAS", "PHONE", "QR", "TOKEN"], required: true },
    value: { type: String, required: true, unique: true },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" }
  },
  { timestamps: true, collection: "identificadores_pago" }
);

export default mongoose.model("PaymentIdentifier", paymentIdentifierSchema);
