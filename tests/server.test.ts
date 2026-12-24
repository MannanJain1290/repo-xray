
import {
  describe,
  it,
  expect,
  beforeAll,
} from "vitest";

import request from "supertest";
import path from "node:path";

import {
  scanRepository,
} from "../src/scanner/scanner.js";

import {
  parseRepository,
} from "../src/parser/parser.js";

import {
  buildGraph,
} from "../src/graph/builder.js";

import {
  createApp,
} from "../src/server/app.js";

let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  const scanned = await scanRepository({
    rootDir: path.resolve(
      "examples/sample-project"
    ),
    port: 3000,
    open: false,
    ignore: [],
    verbose: false,
  });

  const parsed = await parseRepository(
    scanned
  );

  const graph = buildGraph(
    scanned,
    parsed
  );

  app = createApp(graph);
});

describe("Repo X-Ray API", () => {
  it("returns server health", async () => {
    const res = await request(app)
      .get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    expect(res.body.data.status)
      .toBe("running");
  });

  it("returns repository graph", async () => {
    const res = await request(app)
      .get("/api/graph");

    expect(res.status).toBe(200);

    expect(res.body.data.nodes)
      .toHaveLength(4);

    expect(res.body.data.edges)
      .toHaveLength(3);
  });

  it("returns repository statistics", async () => {
    const res = await request(app)
      .get("/api/stats");

    expect(res.status).toBe(200);

    expect(res.body.data.totalFiles)
      .toBe(4);
  });

  it("returns all nodes", async () => {
    const res = await request(app)
      .get("/api/nodes");

    expect(res.body.data).toHaveLength(4);
  });

  it("returns all edges", async () => {
    const res = await request(app)
      .get("/api/edges");

    expect(res.body.data).toHaveLength(3);
  });

  it("returns circular groups", async () => {
    const res = await request(app)
      .get("/api/cycles");

    expect(res.body.data).toEqual([]);
  });

  it("returns file details", async () => {
    const res = await request(app)
      .get("/api/file")
      .query({ id: "app.js" });

    expect(res.status).toBe(200);

    expect(res.body.data.id)
      .toBe("app.js");

    expect(res.body.data.dependents)
      .toHaveLength(1);
  });

  it("returns 404 for unknown files", async () => {
    const res = await request(app)
      .get("/api/file")
      .query({ id: "missing.js" });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it("rejects missing file IDs", async () => {
    const res = await request(app)
      .get("/api/file");

    expect(res.status).toBe(400);
  });

  it("returns change impact", async () => {
    const res = await request(app)
      .get("/api/impact")
      .query({
        id: "utils/logger.js",
      });

    expect(res.status).toBe(200);

    expect(res.body.data.totalAffected)
      .toBe(3);

    expect(res.body.data.maxDepth)
      .toBe(3);
  });

  it("searches repository files", async () => {
    const res = await request(app)
      .get("/api/search")
      .query({ q: "user" });

    expect(res.status).toBe(200);

    expect(res.body.data)
      .toHaveLength(1);

    expect(res.body.data[0].id)
      .toBe("services/user.js");
  });

  it("returns 404 for unknown endpoints", async () => {
    const res = await request(app)
      .get("/api/unknown");

    expect(res.status).toBe(404);
  });
});
