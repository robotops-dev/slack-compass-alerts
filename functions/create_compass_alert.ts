import { DefineFunction, Schema, SlackFunction } from "deno-slack-sdk/mod.ts";

/**
 * Function definition for the custom workflow step
 */
export const CreateCompassAlert = DefineFunction({
  callback_id: "create_compass_alert",
  title: "Create Compass Alert",
  description:
    "Makes an API call to a remote service and creates a Compass alert",
  source_file: "functions/create_compass_alert.ts",
  input_parameters: {
    properties: {
      apiUrl: {
        type: Schema.types.string,
        description: "The URL of the remote API endpoint",
      },
      method: {
        type: Schema.types.string,
        description: "HTTP method (GET, POST, PUT, DELETE, etc.)",
        default: "GET",
      },
      headers: {
        type: Schema.types.object,
        description: "Optional HTTP headers to include in the request",
        properties: {},
        additionalProperties: true,
      },
      body: {
        type: Schema.types.string,
        description: "Optional request body (JSON string)",
      },
      apiKey: {
        type: Schema.types.string,
        description: "Optional API key for authentication",
      },
      alertMessage: {
        type: Schema.types.string,
        description:
          "Optional Compass alert message. Defaults to a synthesized message.",
      },
    },
    required: ["apiUrl"],
  },
  output_parameters: {
    properties: {
      status: {
        type: Schema.types.number,
        description: "HTTP status code from the API response",
      },
      data: {
        type: Schema.types.object,
        description: "Response data from the API",
        properties: {},
        additionalProperties: true,
      },
      success: {
        type: Schema.types.boolean,
        description: "Whether the API call was successful",
      },
      error: {
        type: Schema.types.string,
        description: "Error message if the API call failed",
      },
    },
    required: ["status", "success"],
  },
});

/**
 * Function implementation
 */
export default SlackFunction(CreateCompassAlert, async ({ inputs, env }) => {
  const { apiUrl, method = "GET", headers = {}, body, apiKey } = inputs;

  try {
    // Prepare request headers
    const requestHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      ...headers,
    };

    // Add API key if provided
    if (apiKey) {
      requestHeaders["Authorization"] = `Bearer ${apiKey}`;
    }

    // Prepare request options
    const requestOptions: RequestInit = {
      method: method.toUpperCase(),
      headers: requestHeaders,
    };

    // Add body if provided and method supports it
    if (body && ["POST", "PUT", "PATCH"].includes(method.toUpperCase())) {
      requestOptions.body = body;
    }

    // Make the API call
    const response = await fetch(apiUrl, requestOptions);
    const status = response.status;
    const isSuccess = status >= 200 && status < 300;

    let data = {};
    let error = "";

    try {
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { text };
      }
    } catch (parseError) {
      error = `Failed to parse response: ${parseError.message}`;
    }

    if (!isSuccess) {
      error = error || `API call failed with status ${status}`;
    }

    // Attempt to create an Atlassian Compass alert if env vars are present
    let compassResult:
      | {
          success: boolean;
          status?: number;
          response?: unknown;
          error?: string;
        }
      | undefined = undefined;

    const compassCloudId = env?.COMPASS_CLOUD_ID;
    const compassEmail = env?.COMPASS_EMAIL;
    const compassApiToken = env?.COMPASS_API_TOKEN;

    if (compassCloudId && compassEmail && compassApiToken) {
      try {
        const basicAuth = btoa(`${compassEmail}:${compassApiToken}`);
        const alertMessage: string =
          inputs?.alertMessage ||
          `Remote API call to ${apiUrl} returned status ${status}`;
        const alertDescription =
          typeof data === "object" ? JSON.stringify(data).slice(0, 4000) : "";

        const compassResponse = await fetch(
          `https://api.atlassian.com/compass/cloud/${compassCloudId}/ops/v1/alerts`,
          {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Basic ${basicAuth}`,
            },
            body: JSON.stringify({
              message: alertMessage,
              source: "Slack Workflow",
              description: alertDescription,
              tags: ["slack", "automation"],
            }),
          }
        );

        const compassOk = compassResponse.ok;
        let compassBody: unknown = {};
        try {
          compassBody = await compassResponse.json();
        } catch (_) {
          // ignore parse errors
        }

        compassResult = {
          success: compassOk,
          status: compassResponse.status,
          response: compassBody,
          error: compassOk ? undefined : `Compass alert creation failed`,
        };
      } catch (compassError) {
        compassResult = {
          success: false,
          error: compassError?.message || "Compass alert creation error",
        };
      }
    }

    return {
      outputs: {
        status,
        data: {
          ...(typeof data === "object" ? data : { value: data }),
          compass: compassResult,
        },
        success: isSuccess,
        error: error || undefined,
      },
    };
  } catch (error) {
    return {
      outputs: {
        status: 0,
        data: {},
        success: false,
        error: error.message || "Unknown error occurred",
      },
    };
  }
});
