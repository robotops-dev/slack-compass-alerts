import { Manifest } from "deno-slack-sdk/mod.ts";
import { CreateCompassAlert } from "./functions/create_compass_alert.ts";
import NewFieldIssueWorkflow from "./workflows/new_field_issue.ts";

/**
 * The app manifest contains the app's configuration. This
 * file defines attributes like app name and description.
 * https://api.slack.com/automation/manifest
 */
export default Manifest({
  name: "compass-alerts",
  description: "A custom workflow step that creates a Compass alert",
  icon: "assets/default_new_app_icon.png",
  functions: [CreateCompassAlert],
  workflows: [NewFieldIssueWorkflow],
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
