<h1 align="center">Serper MCP Server</h1>

<p align="center">
  <b>Google Search, Maps, Scholar, News, Shopping and web scraping for AI agents, through the <a href="https://serper.dev">Serper API</a>.</b><br>
  A web search MCP server for Claude, Cursor, VS Code, Windsurf, Cline and any Model Context Protocol client.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/serper-search-scrape-mcp-server"><img src="https://img.shields.io/npm/v/serper-search-scrape-mcp-server?color=cb3837&logo=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/serper-search-scrape-mcp-server"><img src="https://img.shields.io/npm/dm/serper-search-scrape-mcp-server?color=cb3837" alt="npm downloads"></a>
  <a href="https://github.com/marcopesani/mcp-server-serper/stargazers"><img src="https://img.shields.io/github/stars/marcopesani/mcp-server-serper?style=flat&logo=github" alt="GitHub stars"></a>
  <a href="https://modelcontextprotocol.io/specification/2026-07-28"><img src="https://img.shields.io/badge/MCP-2026--07--28-4f46e5" alt="MCP spec 2026-07-28"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/marcopesani/mcp-server-serper" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://cursor.com/en/install-mcp?name=serper&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsInNlcnBlci1zZWFyY2gtc2NyYXBlLW1jcC1zZXJ2ZXIiXSwiZW52Ijp7IlNFUlBFUl9BUElfS0VZIjoieW91cl9hcGlfa2V5X2hlcmUifX0%3D"><img src="https://img.shields.io/badge/Install_in-Cursor-000000?style=for-the-badge&logo=cursor&logoColor=white" alt="Install in Cursor"></a>
  <a href="https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522serper%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522serper-search-scrape-mcp-server%2522%255D%252C%2522env%2522%253A%257B%2522SERPER_API_KEY%2522%253A%2522%2524%257Binput%253Aserper_api_key%257D%2522%257D%252C%2522inputs%2522%253A%255B%257B%2522type%2522%253A%2522promptString%2522%252C%2522id%2522%253A%2522serper_api_key%2522%252C%2522description%2522%253A%2522Serper%2520API%2520key%2522%252C%2522password%2522%253Atrue%257D%255D%257D"><img src="https://img.shields.io/badge/Install_in-VS_Code-0098FF?style=for-the-badge&logo=visualstudiocode&logoColor=white" alt="Install in VS Code"></a>
</p>

Serper MCP Server gives your AI assistant live Google results: web search, images, videos, news, places, Google Maps and reviews, shopping, Google Lens, Google Scholar, Google Patents, autocomplete, and a webpage scraper that returns clean text or markdown. It runs locally over stdio or as a stateless remote MCP server over Streamable HTTP.

<a href="https://glama.ai/mcp/servers/marcopesani/mcp-server-serper">
  <img src="https://glama.ai/mcp/servers/marcopesani/mcp-server-serper/badges/card.svg" alt="Serper MCP Server on Glama: quality and maintenance score" />
</a>

## Features

- **13 tools, one API key.** Every Google search type that Serper offers, plus webpage scraping.
- **Structured output.** Each tool declares an output schema and returns typed `structuredContent`, JSON text and resource links to every result page.
- **Validated against the real API.** Request and response schemas were checked field by field against about 2,000 live Serper responses. Bad arguments (for example an unknown country code) are rejected before any credits are spent.
- **Cost aware.** Each tool description states its Serper credit cost, so the model can pick the cheapest call.
- **Stateless.** No sessions and no stored data. The HTTP mode serves each request with a fresh server, so you can scale it horizontally.
- **Current protocol.** MCP spec `2026-07-28` on the TypeScript SDK v2, with tool titles, read-only annotations, server instructions and prompts. Clients that use 2025 revisions still work.

## Quick start

1. Get an API key at [serper.dev](https://serper.dev).
2. Add this standard config to your MCP client:

```json
{
  "mcpServers": {
    "serper": {
      "command": "npx",
      "args": ["-y", "serper-search-scrape-mcp-server"],
      "env": {
        "SERPER_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

Requires Node.js 26 or later.

## Install in your MCP client

<details>
<summary><b>Claude Desktop</b></summary>

Open **Settings > Developer > Edit Config** and add the standard config above. The file is at:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

Restart Claude Desktop after you save.
</details>

<details>
<summary><b>Claude Code</b></summary>

```bash
claude mcp add serper -e SERPER_API_KEY=your_api_key_here -- npx -y serper-search-scrape-mcp-server
```
</details>

<details>
<summary><b>Cursor</b></summary>

Click the **Install in Cursor** button above, or add the standard config to `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (project).
</details>

<details>
<summary><b>VS Code</b></summary>

Click the **Install in VS Code** button above. VS Code asks for your Serper API key and stores it as a secret. To configure it by hand, add this to `.vscode/mcp.json`:

```json
{
  "inputs": [
    { "type": "promptString", "id": "serper_api_key", "description": "Serper API key", "password": true }
  ],
  "servers": {
    "serper": {
      "command": "npx",
      "args": ["-y", "serper-search-scrape-mcp-server"],
      "env": { "SERPER_API_KEY": "${input:serper_api_key}" }
    }
  }
}
```
</details>

<details>
<summary><b>Windsurf</b></summary>

Add the standard config to `~/.codeium/windsurf/mcp_config.json`.
</details>

<details>
<summary><b>Cline</b></summary>

Open **MCP Servers > Configure MCP Servers** and add:

```json
{
  "mcpServers": {
    "serper": {
      "command": "npx",
      "args": ["-y", "serper-search-scrape-mcp-server"],
      "env": { "SERPER_API_KEY": "your_api_key_here" },
      "disabled": false,
      "autoApprove": ["google_search", "scrape"]
    }
  }
}
```

`autoApprove` lists the tools that run without asking each time.
</details>

<details>
<summary><b>Codex CLI</b></summary>

```bash
codex mcp add serper --env SERPER_API_KEY=your_api_key_here -- npx -y serper-search-scrape-mcp-server
```
</details>

<details>
<summary><b>Docker</b></summary>

```bash
docker build -t mcp-server-serper .

# stdio
docker run -i --rm -e SERPER_API_KEY=your_api_key_here mcp-server-serper

# Streamable HTTP on port 3000
docker run --rm -p 3000:3000 \
  -e SERPER_API_KEY=your_api_key_here \
  -e MCP_TRANSPORT=http -e HOST=0.0.0.0 \
  -e MCP_AUTH_TOKEN=choose_a_long_secret \
  mcp-server-serper
```
</details>

## Tools

All tools are read-only. Each one returns the Serper response as `structuredContent`, as JSON text, and as one resource link per result that points to a web page.

| Tool | What it does | Credits per call |
|---|---|---|
| `google_search` | Google web search: organic results, knowledge graph, people also ask, related searches. Supports search operators. | 1 |
| `google_images` | Image search: image and thumbnail URLs, sizes and source pages | 1 |
| `google_videos` | Video search: title, link, channel, duration and date | 1 |
| `google_news` | News search: articles with source and date | 1 |
| `google_places` | Local business search: address, coordinates, rating, phone, website | 1 |
| `google_maps` | Google Maps search, or one place by `placeId` or `cid`: opening hours, rating, IDs | 3 |
| `google_maps_reviews` | Reviews of one Google Maps place (`fid`, `cid` or `placeId`), with paging | 1 |
| `google_shopping` | Product search: price, source, rating and delivery | 2 |
| `google_lens` | Visual search: pages that show the image at a given URL | 3 |
| `google_scholar` | Academic search: publication info, year, citations and PDF links | 1 |
| `google_patents` | Patent search: inventor, assignee, dates, publication number and PDF | 1 |
| `google_autocomplete` | Google query suggestions for a partial query | 1 |
| `scrape` | Web scraping of one page: text, optional markdown, JSON-LD and head metadata | 2 or more |

Credit costs are the ones shown in the Serper playground.

**Location and language.** `gl` (country, for example `us`, `gb`, `de`) and `hl` (language, for example `en`, `pt-br`) accept the codes that the Serper playground offers.

**Google Search operators.** Pass these as `google_search` arguments instead of writing them into the query: `site`, `filetype`, `inurl`, `intitle`, `related`, `cache`, `before`, `after`, `exact`, `exclude` (comma-separated), `or` (comma-separated).

### Prompts

| Prompt | Use |
|---|---|
| `research-topic` | Structured research on a topic, basic or detailed |
| `compare-sources` | Compare what several sources say about a topic |
| `fact-check` | Check a claim against authoritative sources |
| `news-analysis` | Analyze news coverage of a topic across outlets |
| `technical-search` | Programming and technical search for a given stack |

List arguments (`focus_areas`, `tech_stack`) are comma-separated strings.

## Example prompts

- "Search Google for the latest TypeScript 7 release notes and summarize the breaking changes."
- "Find Italian restaurants near Union Square on Google Maps and show the reviews of the best rated one."
- "Find the three most cited Google Scholar papers on retrieval-augmented generation since 2024."
- "Scrape https://modelcontextprotocol.io and give me the page as markdown."
- "What does Google News say about the EU AI Act this week?"

## Remote MCP server (Streamable HTTP)

Run the server over HTTP to share one instance with several clients or to host it:

```bash
SERPER_API_KEY=your_api_key_here MCP_AUTH_TOKEN=choose_a_long_secret \
  npx -y serper-search-scrape-mcp-server --http
```

The endpoint is `http://127.0.0.1:3000/mcp`. The server is stateless: every request gets a fresh MCP server instance and no data is kept between requests.

| Variable | Default | Meaning |
|---|---|---|
| `SERPER_API_KEY` | (required) | Your Serper API key. In HTTP mode, every call from every client is billed to this key. |
| `MCP_TRANSPORT` | `stdio` | `http` has the same effect as `--http` |
| `HOST` | `127.0.0.1` | Bind address |
| `PORT` | `3000` | Port |
| `MCP_AUTH_TOKEN` | (none) | When set, every request needs `Authorization: Bearer <token>`. Required when `HOST` is not a loopback address. |
| `MCP_ALLOWED_HOSTS` | (none) | Comma-separated host names accepted in the `Host` and `Origin` headers on a non-loopback bind. On loopback, only localhost names are accepted. |

Connect a client that supports remote servers with the URL and the bearer token, for example:

```json
{
  "mcpServers": {
    "serper": {
      "type": "http",
      "url": "https://your-host.example.com/mcp",
      "headers": { "Authorization": "Bearer choose_a_long_secret" }
    }
  }
}
```

## FAQ

**How do I add Google search to Claude?**
Get a Serper API key, then add the standard config to Claude Desktop or run the `claude mcp add` command for Claude Code. Claude can then call `google_search` and the other tools.

**What does it cost?**
The server is free and open source (MIT). Searches use your Serper credits. The cost of each tool is in the table above and in each tool description.

**Can it read a web page, not only search?**
Yes. The `scrape` tool returns the text of a page, and markdown when you set `includeMarkdown`.

**Does it keep any data?**
No. The server is stateless and stores nothing. Requests go only to the Serper API.

## Development

```bash
npm install
npm run build              # compile to build/
npm run watch              # compile on change
npm test                   # unit and in-process server tests (no network)
npm run test:integration   # calls the real Serper API and spends credits
npm run inspector          # open the MCP Inspector
```

`npm run test:integration` reads `SERPER_API_KEY` from the environment, for example `node --env-file=.env` or `export SERPER_API_KEY=...`.

## License

[MIT](LICENSE)
