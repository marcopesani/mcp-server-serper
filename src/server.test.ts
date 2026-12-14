import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import fixtures from "./serper/fixtures.json" with { type: "json" };
import { createHttpApp } from "./http.js";
import type { ISerperClient } from "./serper/client.js";
import type { Endpoint } from "./serper/serper.schemas.js";

const URL_ = "http://test.local/mcp";

/** Serper stub: answers each endpoint with its recorded fixture and records the requests. */
function stubSerper(override?: (endpoint: Endpoint) => unknown) {
  const calls: { endpoint: Endpoint; body: unknown }[] = [];
  const client: ISerperClient = {
    async request(endpoint, body) {
      calls.push({ endpoint, body });
      if (override) return override(endpoint);
      return (fixtures as Record<string, unknown>)[endpoint];
    },
  };
  return { client, calls };
}

const clients: Client[] = [];
afterEach(async () => {
  await Promise.all(clients.splice(0).map((c) => c.close()));
});

async function connect(serper: ISerperClient, mode: "auto" | "legacy" = "auto") {
  const app = createHttpApp(serper);
  const transport = new StreamableHTTPClientTransport(new URL(URL_), {
    fetch: (url, init) => app.fetch(new Request(url, init)),
  });
  const client = new Client({ name: "test", version: "1.0.0" }, mode === "auto" ? { versionNegotiation: { mode: "auto" } } : {});
  await client.connect(transport);
  clients.push(client);
  return client;
}

describe("discovery", () => {
  it("lists the tools in a fixed order, with titles, read-only annotations and output schemas", async () => {
    const client = await connect(stubSerper().client);
    expect(client.getProtocolEra()).toBe("modern");
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual([
      "google_search", "google_images", "google_videos", "google_news", "google_places", "google_maps",
      "google_maps_reviews", "google_shopping", "google_lens", "google_scholar", "google_patents", "google_autocomplete", "scrape",
    ]);
    for (const tool of tools) {
      expect(tool.title).toBeTruthy();
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, openWorldHint: true });
      expect(tool.outputSchema).toBeDefined();
      for (const [param, schema] of Object.entries(tool.inputSchema.properties ?? {})) {
        expect((schema as { description?: string }).description, `${tool.name}.${param}`).toBeTruthy();
      }
    }
    expect(client.getInstructions()).toContain("google_search");
  });

  it("serves a 2025-era client without a session", async () => {
    const client = await connect(stubSerper().client, "legacy");
    expect(client.getProtocolEra()).toBe("legacy");
    expect((await client.listTools()).tools).toHaveLength(13);
  });
});

describe("google_search", () => {
  it("sends only q when only q is given, and returns structured content and a resource link per web result", async () => {
    // The recorded links are shortened and are not URLs; use real ones here.
    const organic = fixtures.search.organic.map((o, i) => ({ ...o, link: `https://example.com/${i}` }));
    const serper = stubSerper(() => ({ ...fixtures.search, organic }));
    const client = await connect(serper.client);
    const result = await client.callTool({ name: "google_search", arguments: { q: "apple inc" } });

    expect(result.isError).toBeFalsy();
    expect(serper.calls).toEqual([{ endpoint: "search", body: { q: "apple inc" } }]);
    expect(result.structuredContent).toMatchObject({ organic });
    const links = (result.content as { type: string; uri?: string }[]).filter((c) => c.type === "resource_link");
    expect(links.map((l) => l.uri)).toEqual(organic.map((o) => o.link));
  });

  it("skips resource links for values that are not URLs", async () => {
    const client = await connect(stubSerper().client);
    const result = await client.callTool({ name: "google_search", arguments: { q: "apple inc" } });
    expect((result.content as { type: string }[]).filter((c) => c.type === "resource_link")).toEqual([]);
  });

  it("turns operator arguments into the query string", async () => {
    const serper = stubSerper();
    const client = await connect(serper.client);
    await client.callTool({ name: "google_search", arguments: { q: "mcp", site: "github.com", exclude: "spam" } });
    expect(serper.calls[0].body).toEqual({ q: "mcp site:github.com -spam" });
  });

  it("rejects an unknown country code without calling Serper", async () => {
    const serper = stubSerper();
    const client = await connect(serper.client);
    const result = await client.callTool({ name: "google_search", arguments: { q: "x", gl: "zz" } });
    expect(result.isError).toBe(true);
    const text = (result.content as { text: string }[])[0].text;
    // A short message, not the 240 accepted codes.
    expect(text).toContain("gl: not an accepted value");
    expect(text.length).toBeLessThan(200);
    expect(serper.calls).toHaveLength(0);
  });

  it("rejects a missing q without calling Serper", async () => {
    const serper = stubSerper();
    const client = await connect(serper.client);
    const result = await client.callTool({ name: "google_search", arguments: {} });
    expect(result.isError).toBe(true);
    expect(serper.calls).toHaveLength(0);
  });

  it("returns a Serper failure as a tool error", async () => {
    const client = await connect(
      stubSerper(() => {
        throw new Error("Serper API error: 403 Forbidden - Unauthorized");
      }).client
    );
    const result = await client.callTool({ name: "google_search", arguments: { q: "x" } });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain("403");
  });

  it("returns an unexpected response shape as a tool error that keeps the raw response", async () => {
    const client = await connect(stubSerper(() => ({ unexpected: "shape" })).client);
    const result = await client.callTool({ name: "google_search", arguments: { q: "x" } });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain("unexpected");
  });
});

describe("other endpoints", () => {
  it("google_maps_reviews needs fid, cid or placeId", async () => {
    const serper = stubSerper();
    const client = await connect(serper.client);
    const result = await client.callTool({ name: "google_maps_reviews", arguments: { sortBy: "newest" } });
    expect(result.isError).toBe(true);
    expect(serper.calls).toHaveLength(0);
  });

  it("scrape calls the webpage endpoint and returns structured content", async () => {
    const serper = stubSerper();
    const client = await connect(serper.client);
    const result = await client.callTool({ name: "scrape", arguments: { url: "https://example.com" } });
    expect(result.isError).toBeFalsy();
    expect(serper.calls[0]).toEqual({ endpoint: "webpage", body: { url: "https://example.com" } });
    expect(result.structuredContent).toMatchObject({ text: fixtures.webpage.text });
  });
});

describe("prompts", () => {
  it("research-topic lists comma-separated focus areas", async () => {
    const client = await connect(stubSerper().client);
    const { messages } = await client.getPrompt({ name: "research-topic", arguments: { topic: "MCP", focus_areas: "a, b" } });
    expect((messages[0].content as { text: string }).text).toContain("Focus specifically on these areas: a, b");
  });

  it("lists five prompts, including news-analysis", async () => {
    const client = await connect(stubSerper().client);
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name)).toEqual(["research-topic", "compare-sources", "fact-check", "news-analysis", "technical-search"]);
  });
});

describe("HTTP endpoint", () => {
  const post = (app: ReturnType<typeof createHttpApp>, path: string, headers: Record<string, string> = {}) =>
    app.fetch(new Request(`http://test.local${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: "{}" }));

  it("answers 404 outside /mcp", async () => {
    expect((await post(createHttpApp(stubSerper().client), "/other")).status).toBe(404);
  });

  it("answers 405 to GET on /mcp", async () => {
    const app = createHttpApp(stubSerper().client);
    expect((await app.fetch(new Request(URL_, { method: "GET" }))).status).toBe(405);
  });

  it("answers 401 without the bearer token or with a wrong one, and never calls Serper", async () => {
    const serper = stubSerper();
    const app = createHttpApp(serper.client, "secret");
    expect((await post(app, "/mcp")).status).toBe(401);
    expect((await post(app, "/mcp", { authorization: "Bearer wrong" })).status).toBe(401);
    expect(serper.calls).toHaveLength(0);
  });

  it("serves a client that sends the right bearer token", async () => {
    const app = createHttpApp(stubSerper().client, "secret");
    const transport = new StreamableHTTPClientTransport(new URL(URL_), {
      fetch: (url, init) => app.fetch(new Request(url, init)),
      requestInit: { headers: { authorization: "Bearer secret" } },
    });
    const client = new Client({ name: "test", version: "1.0.0" }, { versionNegotiation: { mode: "auto" } });
    await client.connect(transport);
    clients.push(client);
    expect((await client.listTools()).tools.length).toBe(13);
  });

  it("serves parallel calls independently", async () => {
    const serper = stubSerper();
    const client = await connect(serper.client);
    const results = await Promise.all(
      ["one", "two", "three"].map((q) => client.callTool({ name: "google_search", arguments: { q } }))
    );
    expect(results.every((r) => !r.isError)).toBe(true);
    expect(serper.calls.map((c) => (c.body as { q: string }).q).sort()).toEqual(["one", "three", "two"]);
  });
});

vi.setConfig({ testTimeout: 15000 });
