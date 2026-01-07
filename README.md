# Retool MCP Server

A Model Context Protocol (MCP) server that provides Claude with access to your Retool apps, queries, and resources.

## Features

- **List Apps** - See all Retool apps accessible to your API token
- **Get App Details** - View app structure, queries, and components
- **Get Queries** - Extract SQL/API queries from apps for review
- **List Resources** - See database connections and API configurations
- **Export Apps** - Get full app configuration for deep analysis

## Setup

### 1. Get Retool API Token

1. Go to Retool → Settings → API
2. Create a new API token with appropriate permissions
3. Copy the token

### 2. Install & Build

```bash
cd /Users/junhaolim/Projects/retool-mcp-server
npm install
npm run build
```

### 3. Configure Claude

Add to your Claude settings (`~/.claude.json` or VS Code settings):

```json
{
  "mcpServers": {
    "retool": {
      "type": "stdio",
      "command": "node",
      "args": ["/Users/junhaolim/Projects/retool-mcp-server/dist/index.js"],
      "env": {
        "RETOOL_API_TOKEN": "your-api-token-here"
      }
    }
  }
}
```

For self-hosted Retool, also add:
```json
"env": {
  "RETOOL_API_TOKEN": "your-api-token-here",
  "RETOOL_BASE_URL": "https://your-retool-instance.com"
}
```

### 4. Restart Claude

After adding the configuration, restart Claude Code to load the new MCP server.

## Available Tools

| Tool | Description |
|------|-------------|
| `retool_list_apps` | List all apps (optional search filter) |
| `retool_get_app` | Get app details by ID |
| `retool_get_queries` | Get all queries from an app |
| `retool_list_resources` | List all database/API connections |
| `retool_get_resource` | Get resource details by ID |
| `retool_export_app` | Export full app configuration |
| `retool_list_folders` | List folder structure |

## Usage Examples

Once configured, you can ask Claude things like:

- "List all my Retool apps"
- "Show me the queries in the Operations Dashboard app"
- "What database resources are configured in Retool?"
- "Export the full configuration of app XYZ for review"

## Troubleshooting

### "RETOOL_API_TOKEN is required"
Make sure the environment variable is set in your Claude MCP configuration.

### API permission errors
Ensure your API token has the required scopes:
- `Apps: Read` - For listing and viewing apps
- `Resources: Read` - For viewing database connections

### Self-hosted Retool
Set `RETOOL_BASE_URL` to your instance URL (without trailing slash).
