import { Manifest } from "deno-slack-sdk/mod.ts";
import { CreateCompassAlert } from "./functions/create_compass_alert.ts";

export default Manifest({
  name: "Create Compass Alert",
  description: "A custom workflow step that creates a Compass alert",
  icon: "assets/default_new_app_icon.png",
  functions: [CreateCompassAlert],
  workflows: [],
  outgoingDomains: [
    // Add your remote API domains here, e.g., "api.example.com"
    "api.atlassian.com",
  ],
  botScopes: [
    "commands",
    "chat:write",
    "chat:write.public",
    "workflows.steps:execute",
  ],
});
