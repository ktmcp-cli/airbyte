import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { getConfig, setConfig, isConfigured, getAllConfig } from './config.js';
import {
  listConnections, getConnection, createConnection,
  listSources, getSource, createSource,
  listDestinations, getDestination, createDestination,
  listWorkspaces
} from './api.js';

const program = new Command();

// ============================================================
// Helpers
// ============================================================

function printSuccess(message) {
  console.log(chalk.green('✓') + ' ' + message);
}

function printError(message) {
  console.error(chalk.red('✗') + ' ' + message);
}

function printTable(data, columns) {
  if (!data || data.length === 0) {
    console.log(chalk.yellow('No results found.'));
    return;
  }
  const widths = {};
  columns.forEach(col => {
    widths[col.key] = col.label.length;
    data.forEach(row => {
      const val = String(col.format ? col.format(row[col.key], row) : (row[col.key] ?? ''));
      if (val.length > widths[col.key]) widths[col.key] = val.length;
    });
    widths[col.key] = Math.min(widths[col.key], 45);
  });
  const header = columns.map(col => col.label.padEnd(widths[col.key])).join('  ');
  console.log(chalk.bold(chalk.cyan(header)));
  console.log(chalk.dim('─'.repeat(header.length)));
  data.forEach(row => {
    const line = columns.map(col => {
      const val = String(col.format ? col.format(row[col.key], row) : (row[col.key] ?? ''));
      return val.substring(0, widths[col.key]).padEnd(widths[col.key]);
    }).join('  ');
    console.log(line);
  });
  console.log(chalk.dim(`\n${data.length} result(s)`));
}

function printJson(data) {
  console.log(JSON.stringify(data, null, 2));
}

async function withSpinner(message, fn) {
  const spinner = ora(message).start();
  try {
    const result = await fn();
    spinner.stop();
    return result;
  } catch (error) {
    spinner.stop();
    throw error;
  }
}

function requireAuth() {
  if (!isConfigured()) {
    printError('Airbyte credentials not configured.');
    console.log('\nRun the following to configure:');
    console.log(chalk.cyan('  airbyte config set --api-key YOUR_API_KEY'));
    console.log(chalk.cyan('  airbyte config set --base-url http://localhost:8006/api'));
    process.exit(1);
  }
}

// ============================================================
// Program metadata
// ============================================================

program
  .name('airbyte')
  .description(chalk.bold('Airbyte CLI') + ' - Data integration pipelines from your terminal')
  .version('1.0.0');

// ============================================================
// CONFIG
// ============================================================

const configCmd = program.command('config').description('Manage CLI configuration');

configCmd
  .command('set')
  .description('Set configuration values')
  .option('--api-key <key>', 'Airbyte API key')
  .option('--base-url <url>', 'Airbyte API base URL (default: http://localhost:8006/api)')
  .option('--workspace-id <id>', 'Default workspace ID')
  .action((options) => {
    if (options.apiKey) { setConfig('apiKey', options.apiKey); printSuccess('API key set'); }
    if (options.baseUrl) { setConfig('baseUrl', options.baseUrl); printSuccess(`Base URL set to: ${options.baseUrl}`); }
    if (options.workspaceId) { setConfig('workspaceId', options.workspaceId); printSuccess(`Default workspace ID set: ${options.workspaceId}`); }
    if (!options.apiKey && !options.baseUrl && !options.workspaceId) {
      printError('No options provided. Use --api-key, --base-url, or --workspace-id');
    }
  });

configCmd
  .command('get <key>')
  .description('Get a configuration value')
  .action((key) => {
    const value = getConfig(key);
    if (value === undefined) {
      printError(`Key "${key}" not found`);
    } else {
      console.log(value);
    }
  });

configCmd
  .command('list')
  .description('List all configuration values')
  .action(() => {
    const all = getAllConfig();
    console.log(chalk.bold('\nAirbyte CLI Configuration\n'));
    console.log('API Key:      ', all.apiKey ? chalk.green('*'.repeat(16) + all.apiKey.slice(-4)) : chalk.red('not set'));
    console.log('Base URL:     ', all.baseUrl ? chalk.green(all.baseUrl) : chalk.yellow('using default: http://localhost:8006/api'));
    console.log('Workspace ID: ', all.workspaceId ? chalk.green(all.workspaceId) : chalk.yellow('not set (use --workspace-id with commands)'));
    console.log('');
  });

// ============================================================
// CONNECTIONS
// ============================================================

const connectionsCmd = program.command('connections').description('Manage data sync connections');

connectionsCmd
  .command('list')
  .description('List all connections')
  .option('--workspace-id <id>', 'Workspace ID (uses default if configured)')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    const workspaceId = options.workspaceId || getConfig('workspaceId');
    try {
      const connections = await withSpinner('Fetching connections...', () => listConnections(workspaceId));
      if (options.json) { printJson(connections); return; }
      printTable(connections, [
        { key: 'connectionId', label: 'ID', format: (v) => v?.substring(0, 16) + '...' },
        { key: 'name', label: 'Name' },
        { key: 'status', label: 'Status' },
        { key: 'scheduleType', label: 'Schedule' },
        { key: 'sourceId', label: 'Source ID', format: (v) => v?.substring(0, 12) + '...' },
        { key: 'destinationId', label: 'Dest ID', format: (v) => v?.substring(0, 12) + '...' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

connectionsCmd
  .command('get <connection-id>')
  .description('Get details of a specific connection')
  .option('--json', 'Output as JSON')
  .action(async (connectionId, options) => {
    requireAuth();
    try {
      const conn = await withSpinner('Fetching connection...', () => getConnection(connectionId));
      if (options.json) { printJson(conn); return; }
      console.log(chalk.bold('\nConnection Details\n'));
      console.log('ID:          ', chalk.cyan(conn.connectionId));
      console.log('Name:        ', chalk.bold(conn.name));
      console.log('Status:      ', conn.status === 'active' ? chalk.green(conn.status) : chalk.yellow(conn.status));
      console.log('Schedule:    ', conn.scheduleType || 'manual');
      console.log('Source ID:   ', conn.sourceId);
      console.log('Dest ID:     ', conn.destinationId);
      console.log('');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

connectionsCmd
  .command('create')
  .description('Create a new connection between source and destination')
  .requiredOption('--source-id <id>', 'Source connector ID')
  .requiredOption('--destination-id <id>', 'Destination connector ID')
  .option('--name <name>', 'Connection name')
  .option('--schedule <type>', 'Schedule type (manual|cron|basic)', 'manual')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    try {
      const conn = await withSpinner('Creating connection...', () =>
        createConnection({
          sourceId: options.sourceId,
          destinationId: options.destinationId,
          name: options.name,
          scheduleType: options.schedule
        })
      );
      if (options.json) { printJson(conn); return; }
      printSuccess(`Connection created: ${chalk.bold(conn.name || conn.connectionId)}`);
      console.log('ID:     ', conn.connectionId);
      console.log('Status: ', conn.status);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// SOURCES
// ============================================================

const sourcesCmd = program.command('sources').description('Manage data sources');

sourcesCmd
  .command('list')
  .description('List all sources')
  .option('--workspace-id <id>', 'Workspace ID')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    const workspaceId = options.workspaceId || getConfig('workspaceId');
    try {
      const sources = await withSpinner('Fetching sources...', () => listSources(workspaceId));
      if (options.json) { printJson(sources); return; }
      printTable(sources, [
        { key: 'sourceId', label: 'ID', format: (v) => v?.substring(0, 16) + '...' },
        { key: 'name', label: 'Name' },
        { key: 'sourceName', label: 'Type' },
        { key: 'workspaceId', label: 'Workspace', format: (v) => v?.substring(0, 12) + '...' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

sourcesCmd
  .command('get <source-id>')
  .description('Get details of a specific source')
  .option('--json', 'Output as JSON')
  .action(async (sourceId, options) => {
    requireAuth();
    try {
      const source = await withSpinner('Fetching source...', () => getSource(sourceId));
      if (options.json) { printJson(source); return; }
      console.log(chalk.bold('\nSource Details\n'));
      console.log('ID:          ', chalk.cyan(source.sourceId));
      console.log('Name:        ', chalk.bold(source.name));
      console.log('Type:        ', source.sourceName);
      console.log('Workspace:   ', source.workspaceId);
      console.log('');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

sourcesCmd
  .command('create')
  .description('Create a new data source')
  .requiredOption('--workspace-id <id>', 'Workspace ID')
  .requiredOption('--name <name>', 'Source name')
  .requiredOption('--definition-id <id>', 'Source definition ID')
  .option('--config <json>', 'Connection configuration as JSON')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    let connectionConfiguration = {};
    if (options.config) {
      try { connectionConfiguration = JSON.parse(options.config); } catch {
        printError('Invalid JSON for --config'); process.exit(1);
      }
    }
    try {
      const source = await withSpinner('Creating source...', () =>
        createSource({
          workspaceId: options.workspaceId,
          name: options.name,
          sourceDefinitionId: options.definitionId,
          connectionConfiguration
        })
      );
      if (options.json) { printJson(source); return; }
      printSuccess(`Source created: ${chalk.bold(source.name)}`);
      console.log('ID:   ', source.sourceId);
      console.log('Type: ', source.sourceName);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// DESTINATIONS
// ============================================================

const destinationsCmd = program.command('destinations').description('Manage data destinations');

destinationsCmd
  .command('list')
  .description('List all destinations')
  .option('--workspace-id <id>', 'Workspace ID')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    const workspaceId = options.workspaceId || getConfig('workspaceId');
    try {
      const destinations = await withSpinner('Fetching destinations...', () => listDestinations(workspaceId));
      if (options.json) { printJson(destinations); return; }
      printTable(destinations, [
        { key: 'destinationId', label: 'ID', format: (v) => v?.substring(0, 16) + '...' },
        { key: 'name', label: 'Name' },
        { key: 'destinationName', label: 'Type' },
        { key: 'workspaceId', label: 'Workspace', format: (v) => v?.substring(0, 12) + '...' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

destinationsCmd
  .command('get <destination-id>')
  .description('Get details of a specific destination')
  .option('--json', 'Output as JSON')
  .action(async (destinationId, options) => {
    requireAuth();
    try {
      const dest = await withSpinner('Fetching destination...', () => getDestination(destinationId));
      if (options.json) { printJson(dest); return; }
      console.log(chalk.bold('\nDestination Details\n'));
      console.log('ID:          ', chalk.cyan(dest.destinationId));
      console.log('Name:        ', chalk.bold(dest.name));
      console.log('Type:        ', dest.destinationName);
      console.log('Workspace:   ', dest.workspaceId);
      console.log('');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

destinationsCmd
  .command('create')
  .description('Create a new data destination')
  .requiredOption('--workspace-id <id>', 'Workspace ID')
  .requiredOption('--name <name>', 'Destination name')
  .requiredOption('--definition-id <id>', 'Destination definition ID')
  .option('--config <json>', 'Connection configuration as JSON')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    let connectionConfiguration = {};
    if (options.config) {
      try { connectionConfiguration = JSON.parse(options.config); } catch {
        printError('Invalid JSON for --config'); process.exit(1);
      }
    }
    try {
      const dest = await withSpinner('Creating destination...', () =>
        createDestination({
          workspaceId: options.workspaceId,
          name: options.name,
          destinationDefinitionId: options.definitionId,
          connectionConfiguration
        })
      );
      if (options.json) { printJson(dest); return; }
      printSuccess(`Destination created: ${chalk.bold(dest.name)}`);
      console.log('ID:   ', dest.destinationId);
      console.log('Type: ', dest.destinationName);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// WORKSPACES
// ============================================================

const workspacesCmd = program.command('workspaces').description('List Airbyte workspaces');

workspacesCmd
  .command('list')
  .description('List all workspaces')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    try {
      const workspaces = await withSpinner('Fetching workspaces...', () => listWorkspaces());
      if (options.json) { printJson(workspaces); return; }
      printTable(workspaces, [
        { key: 'workspaceId', label: 'ID', format: (v) => v?.substring(0, 16) + '...' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'slug', label: 'Slug' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// Parse
// ============================================================

program.parse(process.argv);

if (process.argv.length <= 2) {
  program.help();
}
