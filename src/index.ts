#!/usr/bin/env node

/**
 * Serper MCP server. Default transport is stdio. With `--http` (or
 * MCP_TRANSPORT=http) it serves stateless Streamable HTTP at /mcp.
 */
import { createServer as createHttpServer } from "node:http";
import {
  hostHeaderValidation,
  localhostHostValidation,
  localhostOriginValidation,
  originValidation,
  toNodeHandler,
} from "@modelcontextprotocol/node";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createHttpApp, MCP_PATH } from "./http.js";
import { SerperClient } from "./serper/client.js";
import { createServer } from "./server.js";

const env = process.env;
if (!env.SERPER_API_KEY) {
  console.error("SERPER_API_KEY environment variable is required");
  process.exit(1);
}
const client = new SerperClient(env.SERPER_API_KEY);

if (process.argv.includes("--http") || env.MCP_TRANSPORT === "http") {
  const host = env.HOST ?? "127.0.0.1";
  const port = Number(env.PORT ?? 3000);
  const loopback = ["127.0.0.1", "localhost", "::1"].includes(host);
  const authToken = env.MCP_AUTH_TOKEN || undefined;
  if (!loopback && !authToken) {
    console.error(`MCP_AUTH_TOKEN is required when HOST is not a loopback address (HOST=${host})`);
    process.exit(1);
  }

  // Host and Origin checks stop DNS rebinding. On loopback they allow only localhost names;
  // otherwise they allow MCP_ALLOWED_HOSTS (comma-separated hostnames), when set.
  const allowedHosts = (env.MCP_ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean);
  const validateHost = loopback ? localhostHostValidation() : allowedHosts.length ? hostHeaderValidation(allowedHosts) : undefined;
  const validateOrigin = loopback ? localhostOriginValidation() : allowedHosts.length ? originValidation(allowedHosts) : undefined;

  const handle = toNodeHandler(createHttpApp(client, authToken));
  createHttpServer((req, res) => {
    if (validateHost && !validateHost(req, res)) return;
    if (validateOrigin && !validateOrigin(req, res)) return;
    void handle(req, res);
  }).listen(port, host, () => {
    console.error(`Serper MCP server listening on http://${host}:${port}${MCP_PATH}`);
  });
} else {
  serveStdio(() => createServer(client));
}
