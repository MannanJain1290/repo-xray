
import express from "express";
import request from "supertest";

import { describe, it, expect } from "vitest";

import {
  validateLocalRequest,
  securityHeaders,
} from "../src/server/security.js";

const app = express();

app.use(validateLocalRequest);
app.use(securityHeaders);

app.get("/", (_req, res) => {
  res.json({ success: true });
});

describe("Local Server Security", () => {
  it("allows localhost requests", async () => {
    await request(app)
      .get("/")
      .set("Host", "localhost:3000")
      .expect(200);
  });

  it("allows loopback requests", async () => {
    await request(app)
      .get("/")
      .set("Host", "127.0.0.1:3000")
      .expect(200);
  });

  it("rejects untrusted hosts", async () => {
    await request(app)
      .get("/")
      .set("Host", "example.com")
      .expect(403);
  });

  it("rejects external origins", async () => {
    await request(app)
      .get("/")
      .set("Host", "localhost:3000")
      .set("Origin", "https://example.com")
      .expect(403);
  });

  it("rejects cross-site browser requests", async () => {
    await request(app)
      .get("/")
      .set("Host", "localhost:3000")
      .set("Sec-Fetch-Site", "cross-site")
      .expect(403);
  });

  it("adds security headers", async () => {
    const response = await request(app)
      .get("/")
      .set("Host", "localhost:3000")
      .expect(200);

    expect(
      response.headers["x-content-type-options"]
    ).toBe("nosniff");

    expect(
      response.headers["content-security-policy"]
    ).toBeDefined();
  });
});
