import { Manifest } from "deno-slack-sdk/mod.ts";
import { CreateCompassAlert } from "./functions/create_compass_alert.ts";
import { TokenExpiryReminder } from "./functions/token_expiry_reminder.ts";
import NewFieldIssueWorkflow from "./workflows/new_field_issue.ts";
import TokenExpiryReminderWorkflow from "./workflows/token_expiry_reminder.ts";

/**
 * The app manifest contains the app's configuration. This
 * file defines attributes like app name and description.
 * https://api.slack.com/automation/manifest
 */
export default Manifest({
  name: "compass-alerts",
  description: "A custom workflow step that creates a Compass alert",
  icon: "assets/default_new_app_icon.png",
  functions: [CreateCompassAlert, TokenExpiryReminder],
  workflows: [NewFieldIssueWorkflow, TokenExpiryReminderWorkflow],
  outgoingDomains: [
    // Add your remote API domains here, e.g., "api.example.com"
    "api.atlassian.com",
  ],
  botScopes: [
    "commands",
    "chat:write",
    "chat:write.public",
  ],
});
