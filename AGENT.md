# Airbyte CLI - AI Agent Guide

This CLI provides programmatic access to the Airbyte Data Integration API.

## Quick Start for AI Agents

```bash
airbyte config set --api-key YOUR_API_KEY
airbyte config set --workspace-id YOUR_WORKSPACE_ID
airbyte connections list
```

## Available Commands

### config
- `airbyte config set --api-key <key>` - Set API key
- `airbyte config set --base-url <url>` - Set API base URL
- `airbyte config set --workspace-id <id>` - Set default workspace ID
- `airbyte config get <key>` - Get a config value
- `airbyte config list` - List all config values

### connections
- `airbyte connections list` - List all connections
- `airbyte connections list --workspace-id <id>` - List connections in workspace
- `airbyte connections get <connection-id>` - Get connection details
- `airbyte connections create --source-id <id> --destination-id <id>` - Create connection

### sources
- `airbyte sources list` - List all sources
- `airbyte sources get <source-id>` - Get source details
- `airbyte sources create --workspace-id <id> --name <name> --definition-id <id>` - Create source

### destinations
- `airbyte destinations list` - List all destinations
- `airbyte destinations get <destination-id>` - Get destination details
- `airbyte destinations create --workspace-id <id> --name <name> --definition-id <id>` - Create destination

### workspaces
- `airbyte workspaces list` - List all workspaces

## Output Format

All commands output formatted tables by default. Use `--json` flag for machine-readable JSON output.

## Authentication

This CLI supports Airbyte API key authentication. Configure your API key with `airbyte config set --api-key`.
Default API base URL is http://localhost:8006/api for self-hosted Airbyte instances.
