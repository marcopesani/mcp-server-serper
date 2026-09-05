# Serper Search & Scrape MCP Server

[![smithery badge](https://smithery.ai/badge/@marcopesani/mcp-server-serper)](https://smithery.ai/server/@marcopesani/mcp-server-serper)

A TypeScript MCP server that gives AI agents **web search** and **webpage scraping** capabilities through the [Serper API](https://serper.dev). It plugs into Claude Desktop, opencode, VS Code, Cline, and any other MCP-compatible client.

<a href="https://glama.ai/mcp/servers/5zk327i0pj">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/5zk327i0pj/badge" alt="serper-search-scrape-mcp-server MCP server" />
</a>

---

## Table of Contents

- [What it does](#what-it-does)
- [Quick start (Docker Compose)](#quick-start-docker-compose)
- [Requirements](#requirements)
- [Configuration](#configuration)
  - [Environment variables](#environment-variables)
  - [Ports](#ports)
- [Running it](#running-it)
  - [Docker Compose (recommended)](#docker-compose-recommended)
  - [Docker (manual)](#docker-manual)
  - [Local development](#local-development)
- [Connecting clients](#connecting-clients)
  - [HTTP transport (recommended)](#http-transport-recommended)
  - [stdio transport (npx)](#stdio-transport-npx)
- [Verifying it works](#verifying-it-works)
- [Tools](#tools)
- [Troubleshooting](#troubleshooting)

---

## What it does

This server exposes search and scrape tools to MCP clients:

| Tool | Purpose |
| ---- | ------- |
| `google_search` | Rich web search: organic results, knowledge graph, "People also ask", related searches |
| `google_images`, `google_news`, `google_maps`, `google_places`, `google_videos`, `google_shopping`, `google_scholar`, `google_patents`, `google_autocomplete` | Specialized Google search verticals |
| `scrape` | Extract text (and optional markdown) from a URL, including JSON-LD and head metadata |

Search tools support region (`gl`), language (`hl`), pagination, time filters, autocorrection, and advanced operators (`site`, `filetype`, `inurl`, `intitle`, `related`, `exclude`, `exact`, `or`, `before`, `after`).

---

## Quick start (Docker Compose)

The fastest way to get up and running:

```bash
# 1. Create your env file from the template
cp .env.example .env

# 2. Open .env and fill in your two secrets (see Requirements)
#    SERPER_API_KEY=...
#    MCP_AUTH_TOKEN=...

# 3. Build and start
docker compose up -d --build
```

That's it. Your MCP server is now reachable at:

```
MCP endpoint : http://localhost:9100/mcp
Health check : http://localhost:9100/health
```

Jump to [Connecting clients](#connecting-clients) to wire it into opencode, VS Code, or Claude Desktop.

---

## Requirements

- **Node.js >= 18** (for local development; the container has its own Node)
- **Docker + Docker Compose** (for the containerized setup)
- Two secrets:

| Secret | What it is | Where to get it |
| ------ | ---------- | --------------- |
| `SERPER_API_KEY` | Authenticates the server to the Serper API | Create a key at [serper.dev](https://serper.dev) |
| `MCP_AUTH_TOKEN` | Authenticates **clients** to your server's `/mcp` endpoint | **You generate this yourself** — it's a bearer token like a password |

> **About `MCP_AUTH_TOKEN`**: nothing issues this to you. It is an arbitrary secret you pick to protect the MCP endpoint. Any random string works:
>
> ```bash
> openssl rand -hex 32
> ```
>
> Clients must send it as `Authorization: Bearer <token>`, and the server returns `401 Unauthorized` without it.

---

## Configuration

### Environment variables

Create a `.env` file in the repo root (use [`.env.example`](./.env.example) as a template):

```
# Required
SERPER_API_KEY=your_serper_api_key_here
MCP_AUTH_TOKEN=your_bearer_token_here

# Optional (defaults shown)
PORT=3000        # port the server listens on INSIDE the container
HOST_PORT=9100   # port exposed ON your host, mapped to PORT
```

| Variable | Required | Default | Description |
| -------- | -------- | ------- | ----------- |
| `SERPER_API_KEY` | yes | — | Serper API key |
| `MCP_AUTH_TOKEN` | yes | — | Bearer token clients must send to `/mcp` |
| `PORT` | no | `3000` | Port the app binds **inside** the container |
| `HOST_PORT` | no | `9100` | Port published **on your host**, forwarded to `PORT` |

`.env` is gitignored. Only `.env.example` is committed (it contains placeholders, never real secrets).

### Ports

There are two distinct ports — don't confuse them:

```
YOUR HOST :9100 ──► container :3000  (server listens here)
    ▲                                  ▲
 HOST_PORT                          PORT
```

- `HOST_PORT` is what you open in the browser / point clients at.
- `PORT` is what the app listens on inside the container. It **must** match what the Dockerfile healthcheck probes.
- Both are driven from `.env`, so you never hard-code them.

---

## Running it

### Docker Compose (recommended)

Uses the [`docker-compose.yml`](./docker-compose.yml) included in the repo. It builds the image, loads `.env`, maps `HOST_PORT → PORT`, and adds a healthcheck + `restart: unless-stopped`.

```bash
# first time (or after code changes)
docker compose up -d --build

# subsequent starts
docker compose up -d

# stop
docker compose down

# view logs
docker compose logs -f
```

### Docker (manual)

Prefer Compose, but if you'd rather run the image directly:

```bash
docker build -t mcp-server-serper .

docker run --rm -p 9100:3000 \
  -e SERPER_API_KEY=your_serper_api_key \
  -e MCP_AUTH_TOKEN=your_bearer_token \
  mcp-server-serper
```

Or load variables straight from your `.env`:

```bash
docker run --rm -p 9100:3000 --env-file .env mcp-server-serper
```

### Local development

```bash
npm install        # install dependencies
npm run build      # compile TypeScript to build/
npm start          # run the server (requires the env vars above)
```

---

## Connecting clients

### HTTP transport (recommended)

This server ships with an HTTP (Streamable) transport — the current image runs this by default. Point your client at the MCP URL and send the bearer token as a header.

**opencode** (`~/.config/opencode/opencode.json`):

```jsonc
{
  "mcp": {
    "serper-search": {
      "type": "remote",
      "url": "http://localhost:9100/mcp",
      "headers": { "Authorization": "Bearer your_bearer_token_here" },
      "enabled": true
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`):

```json
{
  "servers": {
    "serper-search": {
      "type": "http",
      "url": "http://localhost:9100/mcp",
      "headers": { "Authorization": "Bearer your_bearer_token_here" }
    }
  }
}
```

**Claude Desktop** (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "serper-search": {
      "type": "http",
      "url": "http://localhost:9100/mcp",
      "headers": { "Authorization": "Bearer your_bearer_token_here" }
    }
  }
}
```

### stdio transport (npx)

The server is also published as an npm package, so you can launch it over stdio. **Important:** the server still requires `MCP_AUTH_TOKEN`, and it starts its HTTP listener too. Set both env vars in the client command.

**Claude Desktop**:

```json
{
  "mcpServers": {
    "serper-search": {
      "command": "npx",
      "args": ["-y", "serper-search-scrape-mcp-server"],
      "env": {
        "SERPER_API_KEY": "your_serper_api_key_here",
        "MCP_AUTH_TOKEN": "your_bearer_token_here"
      }
    }
  }
}
```

**Cline**:

```json
{
  "mcpServers": {
    "github.com/marcopesani/mcp-server-serper": {
      "command": "npx",
      "args": ["-y", "serper-search-scrape-mcp-server"],
      "env": {
        "SERPER_API_KEY": "your_serper_api_key_here",
        "MCP_AUTH_TOKEN": "your_bearer_token_here"
      },
      "disabled": false,
      "autoApprove": ["google_search", "scrape"]
    }
  }
}
```

---

## Verifying it works

Once the container is running, check the health endpoint:

```bash
curl http://localhost:9100/health
# {"status":"ok"}
```

Confirm the MCP handshake (uses your `MCP_AUTH_TOKEN`):

```bash
curl -s -X POST http://localhost:9100/mcp \
  -H "Authorization: Bearer your_bearer_token_here" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'
```

You should get a `serverInfo` response back naming the Serper MCP Server.

> `Caveat`: if you change `PORT` in `.env`, the healthcheck and your `curl` host port change accordingly — use `HOST_PORT` for `curl`.

---

## Tools

### `google_search`

Rich web search returning organic results, knowledge graph, "People also ask", and related searches. `q`, `gl`, and `hl` are required.

### Specialized searches

`google_images`, `google_news`, `google_maps`, `google_places`, `google_videos`, `google_shopping`, `google_scholar`, `google_patents`, `google_autocomplete` — each requires `q` and accepts the same optional parameters as `google_search`.

### `scrape`

Extract a page's text (plus optional markdown, JSON-LD, and head metadata). Requires `url`; `includeMarkdown` is optional (default `false`).

---

## Troubleshooting

| Symptom | Cause / fix |
| ------- | ----------- |
| `SERPER_API_KEY environment variable is required` | Server needs a Serper key — set `SERPER_API_KEY` in `.env` |
| `MCP_AUTH_TOKEN environment variable is required` | Server needs the bearer token — set `MCP_AUTH_TOKEN` in `.env` |
| `401 Unauthorized` on `/mcp` | Wrong or missing token in the client's `Authorization` header; regenerate with `openssl rand -hex 32` and use it in **both** `.env` and client config |
| Container starts but `curl /health` fails | Port mismatch — `curl` uses `HOST_PORT` (e.g. 9100), not the internal `PORT` |
| `port is already allocated` | `HOST_PORT` is taken on your machine; pick a free port in `.env` |
| Server unreachable from a client | Make sure the container is running (`docker compose ps`) and the client URL uses `HOST_PORT` |