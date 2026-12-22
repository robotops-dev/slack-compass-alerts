import { DefineWorkflow, Schema } from "deno-slack-sdk/mod.ts";
import { TokenExpiryReminder } from "../functions/token_expiry_reminder.ts";

/**
 * Runs on a weekly schedule. The step itself decides whether the Compass API
 * token is close enough to expiring to post a reminder.
 */
const TokenExpiryReminderWorkflow = DefineWorkflow({
  callback_id: "token_expiry_reminder_workflow",
  title: "Compass Token Expiry Reminder",
  description:
    "Reminds a channel to refresh the Compass API token before it expires",
  input_parameters: {
    properties: {
      channel: {
        type: Schema.slack.types.channel_id,
      },
    },
    required: ["channel"],
  },
});

TokenExpiryReminderWorkflow.addStep(TokenExpiryReminder, {
  channel: TokenExpiryReminderWorkflow.inputs.channel,
});

export default TokenExpiryReminderWorkflow;
