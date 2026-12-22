import { DefineFunction, Schema, SlackFunction } from "deno-slack-sdk/mod.ts";

/** Where a new Atlassian API token is created */
export const TOKEN_URL =
  "https://id.atlassian.com/manage-profile/security/api-tokens";

/** Reminders start this many days before the token expires (six weeks) */
export const REMINDER_WINDOW_DAYS = 42;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Whole days from today (UTC) until the given YYYY-MM-DD date.
 * Negative once the date has passed; undefined if the date is not valid.
 */
export function daysUntil(expires: string, now: Date): number | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expires.trim());
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number);
  const expiry = new Date(Date.UTC(year, month - 1, day));
  if (
    expiry.getUTCFullYear() !== year || expiry.getUTCMonth() !== month - 1 ||
    expiry.getUTCDate() !== day
  ) {
    return undefined;
  }
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return Math.round((expiry.getTime() - today) / MS_PER_DAY);
}

export function buildReminderMessage(
  expires: string,
  daysLeft: number,
  currentEmail?: string,
): string {
  const headline = daysLeft < 0
    ? `:rotating_light: *The Compass API token expired on ${expires}.* "Site Down" requests are NOT creating Compass alerts.`
    : daysLeft === 0
    ? `:rotating_light: *The Compass API token expires today (${expires}).* After that, "Site Down" requests will stop creating Compass alerts.`
    : `:warning: *The Compass API token expires in ${daysLeft} day${
      daysLeft === 1 ? "" : "s"
    } (${expires}).* After that, "Site Down" requests will stop creating Compass alerts.`;

  const account = currentEmail
    ? `the account the token belongs to (currently \`${currentEmail}\`)`
    : "the account the token belongs to";

  return `${headline}

*How to refresh it*
1. Sign in to Atlassian as ${account} and create a new token at ${TOKEN_URL}. Use the plain *Create API token* button and the longest expiry offered (one year).
2. In the \`slack-compass-workflow-step\` repo, set the new token on the deployed app. When the Slack CLI asks which app, pick the deployed one, not the one marked \`(local)\`:
\`\`\`
slack env add COMPASS_API_TOKEN <new-token>
\`\`\`
3. Only if the token was created under a different Atlassian account, update the email to match:
\`\`\`
slack env add COMPASS_EMAIL <atlassian-account-email>
\`\`\`
4. Record the new expiry date so these reminders stop until next time:
\`\`\`
slack env add COMPASS_API_TOKEN_EXPIRES <YYYY-MM-DD>
\`\`\`
No redeploy is needed. To check it worked, submit a "Site Down" request through the Field Support Request Form and confirm the alert shows up in Compass.`;
}

export const TokenExpiryReminder = DefineFunction({
  callback_id: "token_expiry_reminder",
  title: "Compass Token Expiry Reminder",
  description:
    "Posts a reminder to refresh the Compass API token when it is within six weeks of expiring",
  source_file: "functions/token_expiry_reminder.ts",
  input_parameters: {
    properties: {
      channel: {
        type: Schema.slack.types.channel_id,
        description: "Channel to post the reminder in",
      },
    },
    required: ["channel"],
  },
  output_parameters: {
    properties: {
      reminded: {
        type: Schema.types.boolean,
        description: "Whether a reminder was posted",
      },
      daysLeft: {
        type: Schema.types.number,
        description: "Days until the token expires (negative if expired)",
      },
    },
    required: ["reminded"],
  },
});

export default SlackFunction(
  TokenExpiryReminder,
  async ({ inputs, env, client }) => {
    const expires = (env.COMPASS_API_TOKEN_EXPIRES ?? "").trim();
    const daysLeft = daysUntil(expires, new Date());

    let text: string;
    if (daysLeft === undefined) {
      // Without a usable date we cannot tell when to warn, so say so loudly
      // rather than silently never reminding anyone.
      text =
        `:warning: The Compass token reminder cannot work: \`COMPASS_API_TOKEN_EXPIRES\` is ${
          expires ? `set to \`${expires}\`` : "not set"
        } on the compass-alerts Slack app. Set it to the token's expiry date in the \`slack-compass-workflow-step\` repo:
\`\`\`
slack env add COMPASS_API_TOKEN_EXPIRES <YYYY-MM-DD>
\`\`\`
The expiry date is listed next to the token at ${TOKEN_URL}.`;
    } else if (daysLeft > REMINDER_WINDOW_DAYS) {
      console.log(
        `TokenExpiryReminder: token expires ${expires}, ${daysLeft} days away; no reminder needed`,
      );
      return { outputs: { reminded: false, daysLeft } };
    } else {
      text = buildReminderMessage(expires, daysLeft, env.COMPASS_EMAIL);
    }

    const response = await client.chat.postMessage({
      channel: inputs.channel,
      text,
      unfurl_links: false,
    });
    if (!response.ok) {
      console.error("TokenExpiryReminder: failed to post:", response.error);
      return { error: `Failed to post reminder: ${response.error}` };
    }

    console.log(
      `TokenExpiryReminder: posted reminder (expires "${expires}", days left: ${daysLeft})`,
    );
    return { outputs: { reminded: true, daysLeft } };
  },
);
