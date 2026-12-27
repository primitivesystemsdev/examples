import "reflect-metadata";
import assert from "node:assert/strict";
import { Controller, Get, Module, Param, Post, Res } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NodeAdapter, type NestNodeApplication, type NodeResponse } from "@nestjs/platform-node";
import { StockReports } from "./reports.mjs";

@Controller("reports")
class ReportsController {
  constructor(private readonly reports: StockReports) {}

  @Post(":revision")
  save(@Param("revision") revision: string, @Res() res: NodeResponse) {
    return this.respond(revision, "save", res);
  }

  @Get(":revision")
  read(@Param("revision") revision: string, @Res() res: NodeResponse) {
    return this.respond(revision, "read", res);
  }

  private async respond(revision: string, action: "save" | "read", res: NodeResponse) {
    res.setHeader("Cache-Control", "private, no-store");
    const { code, body } = await this.reports.report(revision, action);
    if (action === "save" && (code === 202 || code === 200)) {
      res.setHeader("Location", "/reports/" + encodeURIComponent(revision));
    }
    res.status(code).json(body);
  }
}

@Module({ controllers: [ReportsController], providers: [StockReports] })
class ReportsModule {}

const [action, ...extra] = process.argv.slice(2);
if (extra.length || (action !== "save" && action !== "read")) {
  throw Error("Use node demo.mjs save or node demo.mjs read.");
}

// Each command boots a real Nest app, sends requests in memory and closes it.
const app = await NestFactory.create<NestNodeApplication>(ReportsModule, new NodeAdapter(), {
  logger: false, abortOnError: false,
});
try {
  await app.init();
  const method = action === "save" ? "POST" : "GET";
  const denied = await app.inject({ method, url: "/reports/r1" });
  assert.equal(denied.statusCode, 404);
  const url = "/reports/r2";
  const reply = await app.inject({ method, url });
  console.log(reply.statusCode, reply.payload);
  assert.equal(reply.headers["cache-control"], "private, no-store");
  if (reply.statusCode === 202) {
    assert.deepEqual(reply.json(), { status: "pending" });
  } else if (reply.statusCode === 200) {
    assert.deepEqual(reply.json(), { status: "succeeded", trials: 1_000_000, stockouts: 64_236 });
  } else {
    throw Error("Stop. Check the original plan, worker and queue before continuing.");
  }
  if (method === "POST") assert.equal(reply.headers.location, url);
} finally {
  await app.close();
}
