#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import { RetoolClient } from "./retool-client.js";

// Get API token from environment
const RETOOL_API_TOKEN = process.env.RETOOL_API_TOKEN;
const RETOOL_BASE_URL = process.env.RETOOL_BASE_URL; // Optional, for self-hosted

if (!RETOOL_API_TOKEN) {
  console.error("Error: RETOOL_API_TOKEN environment variable is required");
  process.exit(1);
}

const client = new RetoolClient(RETOOL_API_TOKEN, RETOOL_BASE_URL);

// Create MCP server
const server = new Server(
  {
    name: "retool-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "retool_list_apps",
        description:
          "List all Retool apps accessible to the API token. Returns app names, IDs, and metadata.",
        inputSchema: {
          type: "object",
          properties: {
            search: {
              type: "string",
              description: "Optional search query to filter apps by name",
            },
          },
        },
      },
      {
        name: "retool_get_app",
        description:
          "Get detailed information about a specific Retool app, including its queries and components.",
        inputSchema: {
          type: "object",
          properties: {
            appId: {
              type: "string",
              description: "The app ID or UUID",
            },
          },
          required: ["appId"],
        },
      },
      {
        name: "retool_get_queries",
        description:
          "Get all queries (SQL, REST API, etc.) from a Retool app. Shows the actual query code and configurations.",
        inputSchema: {
          type: "object",
          properties: {
            appId: {
              type: "string",
              description: "The app ID or UUID",
            },
          },
          required: ["appId"],
        },
      },
      {
        name: "retool_list_resources",
        description:
          "List all resources (database connections, API configurations, etc.) available in Retool.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "retool_get_resource",
        description:
          "Get details of a specific resource (database connection, API config, etc.).",
        inputSchema: {
          type: "object",
          properties: {
            resourceId: {
              type: "string",
              description: "The resource ID",
            },
          },
          required: ["resourceId"],
        },
      },
      {
        name: "retool_export_app",
        description:
          "Export the full configuration of a Retool app as JSON. Useful for deep analysis of component wiring and state management.",
        inputSchema: {
          type: "object",
          properties: {
            appId: {
              type: "string",
              description: "The app ID or UUID",
            },
          },
          required: ["appId"],
        },
      },
      {
        name: "retool_list_folders",
        description: "List all folders to understand app organization structure.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ],
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "retool_list_apps": {
        const search = (args as { search?: string })?.search;
        const apps = search
          ? await client.searchApps(search)
          : await client.listApps();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  count: apps.length,
                  apps: apps.map((app) => ({
                    id: app.id,
                    name: app.name,
                    uuid: app.uuid,
                    updatedAt: app.updatedAt,
                  })),
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "retool_get_app": {
        const { appId } = args as { appId: string };
        if (!appId) {
          throw new McpError(ErrorCode.InvalidParams, "appId is required");
        }

        const app = await client.getApp(appId);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(app, null, 2),
            },
          ],
        };
      }

      case "retool_get_queries": {
        const { appId } = args as { appId: string };
        if (!appId) {
          throw new McpError(ErrorCode.InvalidParams, "appId is required");
        }

        const queries = await client.getAppQueries(appId);

        // Format queries for readability
        const formattedQueries = queries.map((q) => ({
          name: q.name,
          type: q.type,
          resource: q.resourceName,
          query: q.query || q.rawQuery,
          config: q.queryConfig,
        }));

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  appId,
                  queryCount: queries.length,
                  queries: formattedQueries,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "retool_list_resources": {
        const resources = await client.listResources();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  count: resources.length,
                  resources: resources.map((r) => ({
                    id: r.id,
                    name: r.name,
                    type: r.type,
                    displayName: r.displayName,
                  })),
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "retool_get_resource": {
        const { resourceId } = args as { resourceId: string };
        if (!resourceId) {
          throw new McpError(ErrorCode.InvalidParams, "resourceId is required");
        }

        const resource = await client.getResource(resourceId);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(resource, null, 2),
            },
          ],
        };
      }

      case "retool_export_app": {
        const { appId } = args as { appId: string };
        if (!appId) {
          throw new McpError(ErrorCode.InvalidParams, "appId is required");
        }

        const exportData = await client.exportApp(appId);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(exportData, null, 2),
            },
          ],
        };
      }

      case "retool_list_folders": {
        const folders = await client.listFolders();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  count: folders.length,
                  folders,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      default:
        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
    }
  } catch (error) {
    if (error instanceof McpError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new McpError(ErrorCode.InternalError, `Retool API error: ${message}`);
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Retool MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
