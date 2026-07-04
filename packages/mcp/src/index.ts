#!/usr/bin/env node
/**
 * Finsaint MCP Server
 *
 * Exposes the Finsaint API as Model Context Protocol tools so any
 * AI (Claude, Cursor, etc.) can query accounts, balances, and transfers.
 *
 * Usage:
 *   FINSAINT_TOKEN=<bearer_token> npx @finsaint/mcp
 *
 * Or add to your MCP config:
 *   {
 *     "mcpServers": {
 *       "finsaint": {
 *         "command": "npx",
 *         "args": ["@finsaint/mcp"],
 *         "env": { "FINSAINT_TOKEN": "<your_token>" }
 *       }
 *     }
 *   }
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { balanceTools } from "./tools/balance";
import { transferTools } from "./tools/transfers";
import { beneficiaryTools } from "./tools/beneficiaries";

const TOKEN = process.env["FINSAINT_TOKEN"];

if (!TOKEN) {
  console.error("Error: FINSAINT_TOKEN environment variable is required.");
  process.exit(1);
}

const server = new McpServer({
  name: "finsaint",
  version: "0.0.1",
});

// ─── Register all tools ───────────────────────────────────────────────────────

const allTools = {
  ...balanceTools,
  ...transferTools,
  ...beneficiaryTools,
};

type AnyTool = {
  description: string;
  inputSchema: { shape?: Record<string, unknown> };
  handler: (input: unknown, token: string) => Promise<unknown>;
};

for (const [name, tool] of Object.entries(allTools) as [string, AnyTool][]) {
  const schema = (tool.inputSchema as { shape?: Record<string, unknown> }).shape ?? {};
  server.tool(
    name,
    tool.description,
    schema,
    async (input: Record<string, unknown>) => {
      try {
        const result = await tool.handler(input, TOKEN!);
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          content: [{ type: "text" as const, text: `Error: ${message}` }],
          isError: true,
        };
      }
    },
  );
}

// ─── Start ────────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Finsaint MCP server running on stdio");
}

main().catch((err: unknown) => {
  console.error("Fatal:", err);
  process.exit(1);
});
