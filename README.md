# Serper Search and Scrape MCP Server
[![smithery badge](https://smithery.ai/badge/@marcopesani/mcp-server-serper)](https://smithery.ai/server/@marcopesani/mcp-server-serper)

A TypeScript-based MCP server that provides web search and webpage scraping capabilities using the Serper API. This server integrates with Claude Desktop to enable powerful web search and content extraction features.

<a href="https://glama.ai/mcp/servers/5zk327i0pj">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/5zk327i0pj/badge" alt="serper-search-scrape-mcp-server MCP server" />
</a>

## Features

The server implements MCP protocol revision `2026-07-28` (and still answers clients that use 2025 revisions). It is stateless: it keeps no sessions and no data between requests.

### Tools

Every tool returns the Serper response as `structuredContent` (with an `outputSchema`), as JSON text, and as one resource link per result that points to a web page. All tools are marked read-only. Each description states the Serper credit cost.

| Tool | Serper endpoint | Use |
|---|---|---|
| `google_search` | `/search` | Web search: organic results, knowledge graph, related searches. Accepts search operators (below). |
| `google_images` | `/images` | Image search |
| `google_videos` | `/videos` | Video search |
| `google_news` | `/news` | News search |
| `google_places` | `/places` | Local business search |
| `google_maps` | `/maps` | Google Maps search, or one place by `placeId` / `cid` |
| `google_maps_reviews` | `/reviews` | Reviews of one place (`fid`, `cid` or `placeId`) |
| `google_shopping` | `/shopping` | Product search |
| `google_lens` | `/lens` | Visual search by image URL |
| `google_scholar` | `/scholar` | Academic search |
| `google_patents` | `/patents` | Patent search |
| `google_autocomplete` | `/autocomplete` | Query suggestions |
| `scrape` | `scrape.serper.dev` | Text, optional markdown, JSON-LD and head metadata of one page |

`gl` (country) and `hl` (language) accept the codes offered by the Serper playground; unknown codes are rejected before any credits are spent.

`google_search` operators, appended to the query: `site`, `filetype`, `inurl`, `intitle`, `related`, `cache`, `before`, `after`, `exact`, `exclude` (comma-separated), `or` (comma-separated).

### Prompts

`research-topic`, `compare-sources`, `fact-check`, `news-analysis`, `technical-search`. List arguments (`focus_areas`, `tech_stack`) are comma-separated strings.

## Requirements

- Node.js >= 26
- Serper API key (set as `SERPER_API_KEY` environment variable)

## Development

```bash
npm install
npm run build      # compile to build/
npm run watch      # compile on change
npm test           # unit and in-process server tests (no network)
npm run test:integration   # calls the real Serper API and spends credits
```

`npm run test:integration` reads `SERPER_API_KEY` from the environment, for example `node --env-file=.env` or `export SERPER_API_KEY=...`.

### Debugging

Use the [MCP Inspector](https://github.com/modelcontextprotocol/inspector):

```bash
npm run inspector
```

## Transports

### stdio (default)

```bash
SERPER_API_KEY=your_api_key_here npx -y serper-search-scrape-mcp-server
```

### Streamable HTTP

```bash
SERPER_API_KEY=your_api_key_here npx -y serper-search-scrape-mcp-server --http
```

The endpoint is `http://127.0.0.1:3000/mcp`. Every request is served by a fresh server instance, so the process can be scaled horizontally without shared state.

| Variable | Default | Meaning |
|---|---|---|
| `MCP_TRANSPORT` | `stdio` | `http` has the same effect as `--http` |
| `HOST` | `127.0.0.1` | Bind address |
| `PORT` | `3000` | Port |
| `MCP_AUTH_TOKEN` | (none) | When set, every request needs `Authorization: Bearer <token>`. Required when `HOST` is not a loopback address, because every call is billed to the configured Serper key. |
| `MCP_ALLOWED_HOSTS` | (none) | Comma-separated host names accepted in the `Host` and `Origin` headers on a non-loopback bind. On loopback, only localhost names are accepted. |

## Installation

### Installing via Smithery

To install Serper Search and Scrape for Claude Desktop automatically via [Smithery](https://smithery.ai/server/@marcopesani/mcp-server-serper):

```bash
npx -y @smithery/cli install @marcopesani/mcp-server-serper --client claude
```

### Claude Desktop

Add the server config at:
- MacOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "serper-search": {
      "command": "npx",
      "args": ["-y", "serper-search-scrape-mcp-server"],
      "env": {
        "SERPER_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

### Cline

1. Open the Cline extension settings
2. Open "MCP Servers" tab
3. Click on "Configure MCP Servers"
4. Add the server config:

```json
{
  "mcpServers": {
    "github.com/marcopesani/mcp-server-serper": {
      "command": "npx",
      "args": ["-y", "serper-search-scrape-mcp-server"],
      "env": {
        "SERPER_API_KEY": "your_api_key_here"
      },
      "disabled": false,
      "autoApprove": ["google_search", "scrape"]
    }
  }
}
```

Additional Cline configuration options:
- `disabled`: Set to `false` to enable the server
- `autoApprove`: List of tools that don't require explicit approval for each use

### Cursor

1. Open the Cursor settings
2. Open "Features" settings
3. In the "MCP Servers" section, click on "Add new MCP Server"
4. Choose a name, and select "command" as "Type"
5. In the "Command" field, enter the following:

```
env SERPER_API_KEY=your_api_key_here npx -y serper-search-scrape-mcp-server
```

### Docker

You can also run the server using Docker. First, build the image:

```bash
docker build -t mcp-server-serper .
```

Then run the container with your Serper API key (stdio):

```bash
docker run -i -e SERPER_API_KEY=your_api_key_here mcp-server-serper
```

Or serve Streamable HTTP from the container:

```bash
docker run -p 3000:3000 -e SERPER_API_KEY=your_api_key_here -e MCP_TRANSPORT=http -e HOST=0.0.0.0 -e MCP_AUTH_TOKEN=choose_a_long_secret mcp-server-serper
```

Alternatively, if you have your environment variables in a `.env` file:

```bash
docker run --env-file .env mcp-server-serper
```

For development, you might want to mount your source code as a volume:

```bash
docker run -v $(pwd):/app --env-file .env mcp-server-serper
```

Note: Make sure to replace `your_api_key_here` with your actual Serper API key.