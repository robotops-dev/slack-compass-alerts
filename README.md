# Slack Custom Workflow Step - Remote API Caller

A custom Slack workflow step built with the Deno Slack SDK that makes API calls
to remote services.

## Features

- Make HTTP requests to any remote API endpoint
- Support for multiple HTTP methods (GET, POST, PUT, DELETE, etc.)
- Custom headers support
- API key authentication
- Request body support
- Error handling and response parsing
- Optional Atlassian Compass alert creation after the API call

# Deno Starter Template

This is a scaffolded Deno template used to build out Slack apps using the Slack
CLI.

**Guide Outline**:

- [Setup](#setup)
  - [Install the Slack CLI](#install-the-slack-cli)
  - [Clone the Template](#clone-the-template)
- [Running Your Project Locally](#running-your-project-locally)
- [Creating Triggers](#creating-triggers)
- [Datastores](#datastores)
- [Testing](#testing)
- [Deploying Your App](#deploying-your-app)
- [Viewing Activity Logs](#viewing-activity-logs)
- [Project Structure](#project-structure)
- [Resources](#resources)

---

## Setup

Before getting started, first make sure you have a development workspace where
you have permission to install apps. **Please note that the features in this
project require that the workspace be part of
[a Slack paid plan](https://slack.com/pricing).**

### Install the Slack CLI

To use this template, you need to install and configure the Slack CLI.
Step-by-step instructions can be found in our
[Quickstart Guide](https://api.slack.com/automation/quickstart).

### Clone the Template

Start by cloning this repository:

```zsh
# Clone this project onto your machine
$ slack create my-app -t slack-samples/deno-starter-template

# Change into the project directory
$ cd my-app
```

## Running Your Project Locally

While building your app, you can see your changes appear in your workspace in
real-time with `slack run`. You'll know an app is the development version if the
name has the string `(local)` appended.

```zsh
# Run app locally
$ slack run

Connected, awaiting events
```

To stop running locally, press `<CTRL> + C` to end the process.

## Creating Triggers

[Triggers](https://api.slack.com/automation/triggers) are what cause workflows
to run. These triggers can be invoked by a user, or automatically as a response
to an event within Slack.

When you `run` or `deploy` your project for the first time, the CLI will prompt
you to create a trigger if one is found in the `triggers/` directory. For any
subsequent triggers added to the application, each must be
[manually added using the `trigger create` command](#manual-trigger-creation).

When creating triggers, you must select the workspace and environment that you'd
like to create the trigger in. Each workspace can have a local development
version (denoted by `(local)`), as well as a deployed version. _Triggers created
in a local environment will only be available to use when running the
application locally._

### Link Triggers

A [link trigger](https://api.slack.com/automation/triggers/link) is a type of
trigger that generates a **Shortcut URL** which, when posted in a channel or
added as a bookmark, becomes a link. When clicked, the link trigger will run the
associated workflow.

Link triggers are _unique to each installed version of your app_. This means
that Shortcut URLs will be different across each workspace, as well as between
[locally run](#running-your-project-locally) and
[deployed apps](#deploying-your-app).

With link triggers, after selecting a workspace and environment, the output
provided will include a Shortcut URL. Copy and paste this URL into a channel as
a message, or add it as a bookmark in a channel of the workspace you selected.
Interacting with this link will run the associated workflow.

**Note: triggers won't run the workflow unless the app is either running locally
or deployed!**

### Manual Trigger Creation

To manually create a trigger, use the following command:

```zsh
$ slack trigger create --trigger-def triggers/sample_trigger.ts
```

## Datastores

For storing data related to your app, datastores offer secure storage on Slack
infrastructure. For an example of a datastore, see
`datastores/sample_datastore.ts`. The use of a datastore requires the
`datastore:write`/`datastore:read` scopes to be present in your manifest.

## Testing

For an example of how to test a function, see
`functions/sample_function_test.ts`. Test filenames should be suffixed with
`_test`.

```
slack env add COMPASS_CLOUD_ID <your-cloud-id>
slack env add COMPASS_EMAIL <your-email>
slack env add COMPASS_API_TOKEN <your-api-token>
slack run
```

Run all tests with `deno test`:

```zsh
$ deno test
```

## Refreshing the Compass API Token

The step authenticates to Compass with an Atlassian API token, and Atlassian
tokens expire after at most one year. Once the token expires, "Site Down"
requests stop creating Compass alerts, even though Slack still shows the
workflow step as completed.

To refresh the token:

1. Sign in to Atlassian as the account the token belongs to (the value of
   `COMPASS_EMAIL`) and create a new token at
   <https://id.atlassian.com/manage-profile/security/api-tokens>. Use the plain
   **Create API token** button and the longest expiry offered (one year).
2. In this repo, set the new token on the deployed app. When the Slack CLI asks
   which app, pick the deployed one, not the one marked `(local)`:

   ```zsh
   slack env add COMPASS_API_TOKEN <new-token>
   ```

3. Only if the token was created under a different Atlassian account, update the
   email to match:

   ```zsh
   slack env add COMPASS_EMAIL <atlassian-account-email>
   ```

4. Record the new expiry date, which is what the expiry reminder reads:

   ```zsh
   slack env add COMPASS_API_TOKEN_EXPIRES <YYYY-MM-DD>
   ```

5. If you run the app locally with `slack run`, update the same values in
   `.env`.

No redeploy is needed. To check it worked, submit a "Site Down" request through
the Field Support Request Form and confirm the alert shows up in Compass.

### Expiry Reminder

A scheduled trigger (`triggers/token_expiry_reminder.ts`) runs the
`token_expiry_reminder` function every Monday. Once the date in
`COMPASS_API_TOKEN_EXPIRES` is within six weeks, it posts these instructions to
`#eng-dev-ops` each week, and keeps posting after the date has passed until the
variable is updated. If the variable is missing or is not a `YYYY-MM-DD` date,
it posts a weekly notice asking for it to be set.

The trigger is created once per app:

```zsh
slack trigger create --trigger-def triggers/token_expiry_reminder.ts
```

## Deploying Your App

Once development is complete, deploy the app to Slack infrastructure using
`slack deploy`:

```zsh
$ slack deploy
```

When deploying for the first time, you'll be prompted to
[create a new link trigger](#creating-triggers) for the deployed version of your
app. When that trigger is invoked, the workflow should run just as it did when
developing locally (but without requiring your server to be running).

## Viewing Activity Logs

Activity logs of your application can be viewed live and as they occur with the
following command:

```zsh
$ slack activity --tail
```

## Project Structure

### `.slack/`

Contains `apps.dev.json` and `apps.json`, which include installation details for
development and deployed apps.

Contains `hooks.json` used by the CLI to interact with the project's SDK
dependencies. It contains script hooks that are executed by the CLI and
implemented by the SDK.

### `datastores/`

[Datastores](https://api.slack.com/automation/datastores) securely store data
for your application on Slack infrastructure. Required scopes to use datastores
include `datastore:write` and `datastore:read`.

### `functions/`

[Functions](https://api.slack.com/automation/functions) are reusable building
blocks of automation that accept inputs, perform calculations, and provide
outputs. Functions can be used independently or as steps in workflows.

### `triggers/`

[Triggers](https://api.slack.com/automation/triggers) determine when workflows
are run. A trigger file describes the scenario in which a workflow should be
run, such as a user pressing a button or when a specific event occurs.

### `workflows/`

A [workflow](https://api.slack.com/automation/workflows) is a set of steps
(functions) that are executed in order.

Workflows can be configured to run without user input or they can collect input
by beginning with a [form](https://api.slack.com/automation/forms) before
continuing to the next step.

### `manifest.ts`

The [app manifest](https://api.slack.com/automation/manifest) contains the app's
configuration. This file defines attributes like app name and description.

## Resources

To learn more about developing automations on Slack, visit the following:

- [Automation Overview](https://api.slack.com/automation)
- [CLI Quick Reference](https://api.slack.com/automation/cli/quick-reference)
- [Samples and Templates](https://api.slack.com/automation/samples)

4. **Configure environment variables for Compass (optional)**:

   - `COMPASS_CLOUD_ID`: Your Compass cloudId
   - `COMPASS_EMAIL`: Atlassian account email
   - `COMPASS_API_TOKEN`: Atlassian API token

   Set them for your Slack app environment:

   ```bash
   slack env add COMPASS_CLOUD_ID <your-cloud-id>
   slack env add COMPASS_EMAIL <your-email>
   slack env add COMPASS_API_TOKEN <your-api-token>
   ```

5. **Deploy the app**:

   ```bash
   slack deploy
   ```

6. **Install the app to your workspace**:
   ```bash
   slack install
   ```

## Usage

Once installed, you can use this function in Slack Workflow Builder:

1. Go to your workspace's Workflow Builder
2. Create or edit a workflow
3. Add a new step
4. Select "Custom Function"
5. Choose "Call Remote API"
6. Configure the inputs:
   - **apiUrl** (required): The URL of the API endpoint
   - **method** (optional): HTTP method (defaults to GET)
   - **headers** (optional): Additional HTTP headers
   - **body** (optional): Request body as JSON string
   - **apiKey** (optional): API key for authentication (will be sent as Bearer
     token)
   - **alertMessage** (optional): Override message for Compass alert

## Input Parameters

- `apiUrl` (required): The full URL of the remote API endpoint
- `method` (optional): HTTP method - GET, POST, PUT, DELETE, PATCH, etc.
  (default: GET)
- `headers` (optional): Object containing additional HTTP headers
- `body` (optional): Request body as a JSON string (used for POST, PUT, PATCH)
- `apiKey` (optional): API key that will be sent as
  `Authorization: Bearer <apiKey>` header

## Output Parameters

- `status`: HTTP status code from the API response
- `data`: Response data from the API. Includes `data.compass` when Compass
  alerting is enabled with env vars.
- `success`: Boolean indicating if the request was successful (2xx status)
- `error`: Error message if the request failed

## Example Workflow

1. Trigger: When a message is posted in a channel
2. Step 1: Call Remote API
   - apiUrl: `https://api.example.com/users`
   - method: `POST`
   - body: `{"name": "{{user.name}}", "message": "{{message.text}}"}`
   - apiKey: `your-api-key-here`
   - alertMessage: `Created alert after calling external service`
3. Step 2: Send a message to the channel with the result

## Development

To run locally:

```bash
slack run
```

## Security Notes

- API keys and sensitive data should be stored securely
- Consider using Slack's environment variables for sensitive configuration
- Always add your API domains to the `outgoingDomains` array in the manifest

## License

MIT
