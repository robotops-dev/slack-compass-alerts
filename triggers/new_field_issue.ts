import type { Trigger } from "deno-slack-sdk/types.ts";
import { TriggerContextData, TriggerTypes } from "deno-slack-api/mod.ts";
import NewFieldIssueWorkflow from "../workflows/new_field_issue.ts";

/**
 * Trigger to report a new field issue
 * This creates a shortcut that you can use in Slack to report an issue
 */
const newFieldIssueTrigger: Trigger<
  typeof NewFieldIssueWorkflow.definition
> = {
  type: TriggerTypes.Shortcut,
  name: "New Field Issue",
  description: "Report a new field issue to Compass",
  workflow: `#/workflows/${NewFieldIssueWorkflow.definition.callback_id}`,
  inputs: {
    interactivity: {
      value: TriggerContextData.Shortcut.interactivity,
    },
    channel: {
      value: TriggerContextData.Shortcut.channel_id,
    },
  },
};

export default newFieldIssueTrigger;
