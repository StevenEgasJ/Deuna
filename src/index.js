import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import { connectDb } from "./config/db.js";
import { startJobs } from "./jobs/cron.js";
import { errorHandler } from "./services/errorHandler.js";
import customerRoutes from "./routes/customers.js";
import accountRoutes from "./routes/accounts.js";
import identifierRoutes from "./routes/identifiers.js";
import transferRoutes from "./routes/transfers.js";
import topupRoutes from "./routes/topups.js";
import qrRoutes from "./routes/qrRequests.js";
import transactionRoutes from "./routes/transactions.js";
import authRoutes from "./routes/auth.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/customers", customerRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/identifiers", identifierRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/recargar", topupRoutes);
app.use("/api/topups", topupRoutes);
app.use("/api/qr-requests", qrRoutes);
app.use("/api/transactions", transactionRoutes);

app.use(errorHandler);

const port = process.env.PORT || 4000;
const rawMongoUri = process.env.MONGO_URI;

const normalizeMongoUri = (uri, defaultDb) => {
  if (!uri) return uri;
  try {
    const parsed = new URL(uri);
    const hasDb = parsed.pathname && parsed.pathname !== "/";
    if (hasDb) return uri;
    if (parsed.search) {
      return uri.replace("/?", `/${defaultDb}?`);
    }
    return uri.endsWith("/") ? `${uri}${defaultDb}` : `${uri}/${defaultDb}`;
  } catch {
    return uri;
  }
};

const mongoUri = normalizeMongoUri(rawMongoUri, "deuna");

if (!mongoUri) {
  throw new Error("MONGO_URI is required");
}

connectDb(mongoUri)
  .then(() => {
    startJobs();
    app.listen(port, () => {
      console.log(`API running on port ${port}`);
    });
  })
  .catch((err) => {
    console.error("DB connection error", err);
    process.exit(1);
  });
