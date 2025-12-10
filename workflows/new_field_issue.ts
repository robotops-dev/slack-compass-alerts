import { DefineWorkflow, Schema } from "deno-slack-sdk/mod.ts";
import { CreateCompassAlert } from "../functions/create_compass_alert.ts";

/**
 * Workflow for handling new field issues
 */
const NewFieldIssueWorkflow = DefineWorkflow({
  callback_id: "new_field_issue_workflow",
  title: "New Field Issue",
  description: "Workflow to report new field issues to Compass",
  input_parameters: {
    properties: {
      interactivity: {
        type: Schema.slack.types.interactivity,
      },
      channel: {
        type: Schema.slack.types.channel_id,
      },
    },
    required: ["interactivity", "channel"],
  },
});

/**
 * Form to collect API call inputs
 */
const inputForm = NewFieldIssueWorkflow.addStep(
  Schema.slack.functions.OpenForm,
  {
    title: "New Field Issue",
    interactivity: NewFieldIssueWorkflow.inputs.interactivity,
    submit_label: "Request Field Support",
    fields: {
      elements: [
        {
          name: "message",
          title: "Issue Summary",
          type: Schema.types.string,
          description: "Short summary of the issue",
        },
        {
          name: "requestedBy",
          title: "Requested By",
          type: Schema.types.string,
          description: "The user who requested the alert",
        },
        {
          name: "description",
          title: "Detailed Description",
          type: Schema.types.string,
          long: true,
          description: "Detailed description of the problem",
        },
        {
          name: "priority",
          title: "Priority",
          type: Schema.types.string,
          enum: ["P1", "P2", "P3", "P4", "P5"],
          default: "P3",
          description: "Priority of the issue (P1 is highest, P5 is lowest)",
        },
        {
          name: "responderTeamId",
          title: "Responder Team ID",
          type: Schema.types.string,
          description: "The Atlassian ID of the team to assign",
        },
      ],
      required: ["message", "requestedBy", "description"],
    },
  },
);

/**
 * Call the CreateCompassAlert function
 */
const compassAlertStep = NewFieldIssueWorkflow.addStep(
  CreateCompassAlert,
  {
    alertMessage: inputForm.outputs.fields.message,
    requestedBy: inputForm.outputs.fields.requestedBy,
    description: inputForm.outputs.fields.description,
    priority: inputForm.outputs.fields.priority,
    responderTeamId: inputForm.outputs.fields.responderTeamId,
  },
);

/**
 * Send results back to the channel
 */
NewFieldIssueWorkflow.addStep(Schema.slack.functions.SendMessage, {
  channel_id: NewFieldIssueWorkflow.inputs.channel,
  message: `✅ Compass Alert Results:

🔔 Status:
• Success: ${compassAlertStep.outputs.success}
• HTTP Status: ${compassAlertStep.outputs.status}
${
    compassAlertStep.outputs.error
      ? `• Error: ${compassAlertStep.outputs.error}`
      : ""
  }

📊 Response Data:
\`\`\`${JSON.stringify(compassAlertStep.outputs.data, null, 2)}\`\`\`
`,
});

export default NewFieldIssueWorkflow;
