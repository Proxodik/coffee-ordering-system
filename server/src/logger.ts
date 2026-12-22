import winston from "winston";
import type { RequestHandler, ErrorRequestHandler } from "express";

export const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console({ stderrLevels: ["error"] })],
});

export function logError(message: string, cause: unknown) {
  const frames = cause instanceof Error ? cause.stack?.split("\n") : [];
  const stack = frames?.filter(line => /^\s+at /.test(line))
    .slice(0, 6).map(line => line.trim().replaceAll(process.cwd(), "."));
  logger.error(message, { stack });
}

export const requestLog: RequestHandler = (req, res, next) => {
  const started = Date.now();
  res.once("finish", () => {
    const url = req.path.replace(/[a-f0-9]{24}/gi, ":id");
    logger.info("HTTP", {
      method: req.method, url,
      ip: req.ip, status: res.statusCode, durationMs: Date.now() - started,
    });
  });
  next();
};

export const errorLog: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const code = error?.status;
  const status = Number.isInteger(code) && code >= 400 && code <= 599 ? code : 500;
  const message = error?.type === "entity.parse.failed" ? "Invalid JSON" : "Request failed";
  logError(message, error);
  res.status(status).json({ message });
};
