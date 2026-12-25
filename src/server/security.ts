
import helmet from "helmet";

import type {
  Request,
  Response,
  NextFunction,
} from "express";

const allowedHosts = new Set([
  "127.0.0.1",
  "localhost",
  "[::1]",
  "::1",
]);

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: null,
    },
  },

  crossOriginEmbedderPolicy: false,

  strictTransportSecurity: false,
});

export function validateLocalRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!allowedHosts.has(req.hostname)) {
    res.status(403).json({
      success: false,
      error: "Invalid request host",
    });

    return;
  }

  const origin = req.headers.origin;

  if (origin) {
    try {
      const parsed = new URL(origin);

      const validProtocol =
        parsed.protocol === "http:" ||
        parsed.protocol === "https:";

      if (
        !validProtocol ||
        !allowedHosts.has(parsed.hostname)
      ) {
        throw new Error("Invalid origin");
      }
    } catch {
      res.status(403).json({
        success: false,
        error: "Cross-origin request blocked",
      });

      return;
    }
  }

  if (
    req.headers["sec-fetch-site"] === "cross-site"
  ) {
    res.status(403).json({
      success: false,
      error: "Cross-site request blocked",
    });

    return;
  }

  next();
}
