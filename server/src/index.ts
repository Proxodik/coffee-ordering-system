import mongoose from "mongoose";
import { logger, logError, requestLog, errorLog } from "./logger";
import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ quiet: true });
import express from "express";
import { connectDatabase } from "./config/database";
import productsRouter from "./routes/products";
import ordersRouter from "./routes/orders";
import authRouter from "./routes/auth";
import cookieParser from "cookie-parser";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(requestLog);
app.use(express.json());
app.get("/health", async (_req, res) => {
  try {
    const db = mongoose.connection.db;
    if (!db || mongoose.connection.readyState !== 1) throw new Error("Offline");
    await db.admin().ping({ timeoutMS: 1500 });
    res.status(200).json({ status: "ok" });
  } catch (error) {
    logError("Database unavailable", error);
    res.status(503).json({ status: "unavailable" });
  }
});
app.use(cookieParser());
app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/auth", authRouter);

app.use(express.static(path.resolve(__dirname, "../../client/dist")));

app.get("/", (_req, res) => {
  res.json({
    message: "Coffee Ordering System API is running",
  });
});

app.use(errorLog);

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    app.listen(PORT, process.env.BIND_HOST || "0.0.0.0", () => {
      logger.info("Server started", { port: PORT });
    });
  } catch (error) {
    logError("Failed to start server", error);
    process.exitCode = 1;
  }
}

startServer();
