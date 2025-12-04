import { DefineFunction, Schema, SlackFunction } from "deno-slack-sdk/mod.ts";
import { encodeBase64 } from "@std/encoding/base64";

/**
 * Function definition for the custom workflow step
 */
export const CreateCompassAlert = DefineFunction({
  callback_id: "create_compass_alert",
  title: "Create Compass Alert",
  description: "Creates an alert in Atlassian Compass",
  source_file: "functions/create_compass_alert.ts",
  input_parameters: {
    properties: {
      alertMessage: {
        type: Schema.types.string,
        description: "The message/summary for the Compass alert",
      },
      requestedBy: {
        type: Schema.types.string,
        description: "The user who requested the alert",
      },
      description: {
        type: Schema.types.string,
        description: "Detailed description of the alert",
      },
      priority: {
        type: Schema.types.string,
        description:
          "Priority of the alert (e.g., CRITICAL, HIGH, MEDIUM, LOW, INFO)",
      },
    },
    required: ["alertMessage", "requestedBy"],
  },
  output_parameters: {
    properties: {
      status: {
        type: Schema.types.number,
        description: "HTTP status code from the Compass API",
      },
      data: {
        type: Schema.types.object,
        description: "Response data from the Compass API",
        additionalProperties: true,
      },
      success: {
        type: Schema.types.boolean,
        description: "Whether the alert creation was successful",
      },
      error: {
        type: Schema.types.string,
        description: "Error message if the request failed",
      },
    },
    required: ["status", "success"],
  },
});

/**
 * Function implementation
 */
export default SlackFunction(
  CreateCompassAlert,
  async (
    { inputs, env }: {
      inputs: {
        alertMessage: string;
        requestedBy: string;
        description?: string;
        priority?: string;
      };
      env: Record<string, string>;
    },
  ) => {
    console.log("CreateCompassAlert started with inputs:", inputs);
    const { alertMessage, requestedBy, description, priority } = inputs;
    const compassCloudId = env.COMPASS_CLOUD_ID;
    const compassEmail = env.COMPASS_EMAIL;
    const compassApiToken = env.COMPASS_API_TOKEN;

    if (!compassCloudId || !compassEmail || !compassApiToken) {
      return {
        outputs: {
          status: 0,
          success: false,
          error:
            "Missing required environment variables: COMPASS_CLOUD_ID, COMPASS_EMAIL, or COMPASS_API_TOKEN",
          data: {},
        },
      };
    } else {
      console.log(
        `CreateCompassAlert: creating alert with cloudId: ${compassCloudId} and email: ${compassEmail}`,
      );
    }

    try {
      // const compassUrl =
      //   "https://api.atlassian.com/jsm/ops/integration/v2/alerts";

      const compassUrl =
        `https://api.atlassian.com/compass/cloud/${compassCloudId}/ops/v1/alerts`;

      const payload: Record<string, unknown> = {
        message: alertMessage,
        source: "Slack Workflow",
        tags: ["slack", "automation"],
      };

      if (requestedBy) {
        const extraProperties: Record<string, string> = {
          requestedBy: requestedBy,
        };
        payload.extraProperties = extraProperties;
      }

      if (description) {
        payload.description = description;
      }

      if (priority) {
        payload.priority = priority;
      }

      console.log("CreateCompassAlert: payload:", JSON.stringify(payload));

      const authString = encodeBase64(`${compassEmail}:${compassApiToken}`);

      console.log("CreateCompassAlert: authString:", authString);

      const response = await fetch(compassUrl, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "Authorization": `Basic ${authString}`,
          // "Authorization": "GenieKey 5b36cc93-81de-4be4-9514-3a03b0224806",
        },
        body: JSON.stringify(payload),
      });

      const status = response.status;
      const isSuccess = status >= 200 && status < 300;

      let data = {};
      let error = "";

      try {
        data = await response.json();
      } catch (parseError) {
        // If JSON parsing fails, try text
        try {
          const text = await response.text();
          data = { text };
        } catch (_) {
          // Ignore
        }
        if (!isSuccess) {
          error = `Failed to parse response: ${parseError.message}`;
        }
      }

      if (!isSuccess) {
        error = error || `Compass API call failed with status ${status}`;
      }

      return {
        outputs: {
          status,
          success: isSuccess,
          data,
          error: error || undefined,
        },
      };
    } catch (error) {
      console.error("CreateCompassAlert failed:", error);
      return {
        outputs: {
          status: 0,
          success: false,
          data: {},
          error: error.message || "Unknown error occurred",
        },
      };
    }
  },
);
