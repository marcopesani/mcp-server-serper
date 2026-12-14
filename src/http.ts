import { createHash, timingSafeEqual } from "node:crypto";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, OAuthError, OAuthErrorCode, requireBearerAuth } from "@modelcontextprotocol/server";
import { ISerperClient } from "./serper/client.js";
import { createServer } from "./server.js";

export const MCP_PATH = "/mcp";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Accepts exactly one static token (constant-time compare). */
function staticTokenVerifier(expected: string) {
  const expectedDigest = digest(expected);
  return {
    async verifyAccessToken(token: string): Promise<AuthInfo> {
      if (!timingSafeEqual(digest(token), expectedDigest)) {
        throw new OAuthError(OAuthErrorCode.InvalidToken, "invalid token");
      }
      // requireBearerAuth rejects tokens without expiresAt; a static token does not expire.
      return { token, clientId: "static-token", scopes: [], expiresAt: Math.floor(Date.now() / 1000) + 3600 };
    },
  };
}

/**
 * Stateless Streamable HTTP endpoint: a fresh MCP server per request, served
 * at /mcp. With authToken set, every request needs `Authorization: Bearer <authToken>`.
 */
export function createHttpApp(client: ISerperClient, authToken?: string) {
  const handler = createMcpHandler(() => createServer(client));
  const gate = authToken ? requireBearerAuth({ verifier: staticTokenVerifier(authToken) }) : undefined;

  return {
    async fetch(request: Request): Promise<Response> {
      if (new URL(request.url).pathname !== MCP_PATH) {
        return new Response("Not Found", { status: 404 });
      }
      if (!gate) return handler.fetch(request);
      const auth = await gate(request);
      if (auth instanceof Response) return auth;
      return handler.fetch(request, { authInfo: auth });
    },
  };
}
