# rollbar-cli

A strict, type-safe command-line interface for the Rollbar API, built using the [@stricli/core](https://github.com/stricli/stricli) framework. This CLI allows you to view and interact with Rollbar items, occurrences, projects, deploys, environments, and users directly from your terminal.

## Features

- **No external HTTP dependencies**: Built with the native `fetch` API, enabling seamless compilation (e.g., `bun compile`).
- **Strict typing**: Follows `verbatimModuleSyntax` and rigorous TS configurations.
- **Environment variables first**: Easily configure your authentication globally or per-command.
- **TDD approach**: Thoroughly tested using `vitest` across both commands and the API client.

## Authentication & Configuration

The CLI relies on three primary environment variables to authenticate with the Rollbar API.

To avoid typing out your credentials every time, export these variables in your shell profile (`~/.bashrc`, `~/.zshrc`, etc.):

```bash
export ROLLBAR_PROJECT_TOKEN="your_project_access_token_here"
export ROLLBAR_ACCOUNT_TOKEN="your_account_access_token_here"
export ROLLBAR_PROJECT_ID="your_default_project_id_here"
```

### Environment Variables

| Variable | Description |
| :--- | :--- |
| `ROLLBAR_PROJECT_TOKEN` | Your Rollbar project access token. Required for querying project-scoped resources like items, occurrences, environments, and deploys. |
| `ROLLBAR_ACCOUNT_TOKEN` | Your Rollbar account access token. Required for account-scoped resources like listing projects and users. |
| `ROLLBAR_PROJECT_ID` | Your default Rollbar project ID. Used as a fallback for commands that require a project ID (like listing deploys). |

> **Note:** Every command that requires a token or a project ID provides a CLI flag (e.g., `--token`, `--project-id`) that you can use to override these environment variables on the fly.

## Usage

The CLI is organized into clear subcommands based on the Rollbar API resource you want to query.

### Items
Manage Rollbar items (errors, warnings, messages).
- `rollbar-cli items list` - List items (supports filtering by `--status`, `--level`, `--environment`, etc.)
- `rollbar-cli items get <id>` - Get a specific item by its ID
- `rollbar-cli items get-by-counter <counter>` - Get a specific item by its counter number
- `rollbar-cli items get-by-uuid <uuid>` - Get a specific item by an occurrence UUID

### Occurrences
Manage specific instances of items.
- `rollbar-cli occurrences list` - List occurrences (supports filtering by `--item-id`)
- `rollbar-cli occurrences get <id>` - Get a specific occurrence by its ID

### Projects
Manage Rollbar projects.
- `rollbar-cli projects list` - List projects (requires account token)
- `rollbar-cli projects get <id>` - Get a specific project (requires account token)

### Deploys
View deployment history.
- `rollbar-cli deploys list` - List deploys (requires project ID)
- `rollbar-cli deploys get <id>` - Get a specific deploy

### Environments
- `rollbar-cli environments list` - List configured project environments

### Users
- `rollbar-cli users list` - List users in the account (requires account token)
- `rollbar-cli users get <id>` - Get a specific user (requires account token)

## Development

This project uses `vitest` for tests and `oxlint` for lightning-fast linting.

```bash
# Install dependencies
bun install

# Build the CLI (tsc + tsup)
bun run build

# Run tests
bun run test

# Lint code
bun run lint
```
