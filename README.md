# Slack Custom Workflow Step - Remote API Caller

A custom Slack workflow step built with the Deno Slack SDK that makes API calls to remote services.

## Features

- Make HTTP requests to any remote API endpoint
- Support for multiple HTTP methods (GET, POST, PUT, DELETE, etc.)
- Custom headers support
- API key authentication
- Request body support
- Error handling and response parsing
- Optional Atlassian Compass alert creation after the API call

## Setup

1. **Install the Slack CLI** (if not already installed):

   ```bash
   npm install -g @slack/cli
   ```

2. **Link your Slack workspace**:

   ```bash
   slack login
   ```

3. **Update the manifest**:

   - Edit `manifest.ts` and add your remote API domains to the `outgoingDomains` array
   - Example: `outgoingDomains: ["api.example.com", "api.other-service.com", "api.atlassian.com"]`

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
   - **apiKey** (optional): API key for authentication (will be sent as Bearer token)
   - **alertMessage** (optional): Override message for Compass alert

## Input Parameters

- `apiUrl` (required): The full URL of the remote API endpoint
- `method` (optional): HTTP method - GET, POST, PUT, DELETE, PATCH, etc. (default: GET)
- `headers` (optional): Object containing additional HTTP headers
- `body` (optional): Request body as a JSON string (used for POST, PUT, PATCH)
- `apiKey` (optional): API key that will be sent as `Authorization: Bearer <apiKey>` header

## Output Parameters

- `status`: HTTP status code from the API response
- `data`: Response data from the API. Includes `data.compass` when Compass alerting is enabled with env vars.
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
