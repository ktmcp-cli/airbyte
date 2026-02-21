> "Six months ago, everyone was talking about MCPs. And I was like, screw MCPs. Every MCP would be better as a CLI."
>
> — [Peter Steinberger](https://twitter.com/steipete), Founder of OpenClaw
> [Watch on YouTube (~2:39:00)](https://www.youtube.com/@lexfridman) | [Lex Fridman Podcast #491](https://lexfridman.com/peter-steinberger/)

# Airbyte CLI

Production-ready CLI for Airbyte Data Integration API.

## Installation

```bash
npm install -g @ktmcp-cli/airbyte
```

## Configuration

```bash
airbyte config set --api-key YOUR_API_KEY
airbyte config set --base-url http://localhost:8006/api
airbyte config set --workspace-id YOUR_WORKSPACE_ID
```

## Usage

### Connections

```bash
# List all connections
airbyte connections list
airbyte connections list --workspace-id <id>

# Get connection details
airbyte connections get <connection-id>

# Create a new connection
airbyte connections create \
  --source-id <source-id> \
  --destination-id <destination-id> \
  --name "My Pipeline" \
  --schedule manual
```

### Sources

```bash
# List all sources
airbyte sources list
airbyte sources list --workspace-id <id>

# Get source details
airbyte sources get <source-id>

# Create a new source
airbyte sources create \
  --workspace-id <id> \
  --name "My PostgreSQL Source" \
  --definition-id decd338e-5647-4c0b-adf4-da0e75f5a750 \
  --config '{"host":"localhost","port":5432,"database":"mydb","username":"user","password":"pass"}'
```

### Destinations

```bash
# List all destinations
airbyte destinations list

# Get destination details
airbyte destinations get <destination-id>

# Create a new destination
airbyte destinations create \
  --workspace-id <id> \
  --name "My BigQuery Destination" \
  --definition-id 22f6c74f-5699-40ff-833c-4a879ea40133 \
  --config '{"project_id":"my-project","dataset_id":"my_dataset"}'
```

### Workspaces

```bash
# List all workspaces
airbyte workspaces list
```

### Configuration

```bash
airbyte config set --api-key YOUR_KEY
airbyte config get apiKey
airbyte config list
```

## JSON Output

All commands support `--json` flag for machine-readable output:

```bash
airbyte connections list --json
airbyte sources get <id> --json
```

## License

MIT


---

## Support KTMCP

If you find this CLI useful, we'd greatly appreciate your support! Share your experience on:
- Reddit
- Twitter/X
- Hacker News

**Incentive:** Users who can demonstrate that their support/advocacy helped advance KTMCP will have their feature requests and issues prioritized.

Just be mindful - these are real accounts and real communities. Authentic mentions and genuine recommendations go a long way!

## Support This Project

If you find this CLI useful, we'd appreciate support across Reddit, Twitter, Hacker News, or Moltbook. Please be mindful - these are real community accounts. Contributors who can demonstrate their support helped advance KTMCP will have their PRs and feature requests prioritized.
