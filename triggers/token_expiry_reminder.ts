import type { Trigger } from "deno-slack-sdk/types.ts";
import { TriggerTypes } from "deno-slack-api/mod.ts";
import TokenExpiryReminderWorkflow from "../workflows/token_expiry_reminder.ts";

/** #eng-dev-ops */
const REMINDER_CHANNEL_ID = "C085KM9HB52";

/**
 * The first run is the next Monday at 15:00 UTC (10am Eastern in winter),
 * worked out when `slack trigger create` is run, since Slack requires a start
 * time in the future.
 */
function nextMondayStart(now = new Date()): string {
  const start = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    15,
  ));
  const daysAhead = (8 - start.getUTCDay()) % 7 || 7;
  start.setUTCDate(start.getUTCDate() + daysAhead);
  return start.toISOString();
}

/**
 * Checks the Compass API token's expiry date every Monday. A reminder is only
 * posted once the token is within six weeks of expiring.
 */
const tokenExpiryReminderTrigger: Trigger<
  typeof TokenExpiryReminderWorkflow.definition
> = {
  type: TriggerTypes.Scheduled,
  name: "Compass token expiry check",
  description: "Weekly check that the Compass API token is not about to expire",
  workflow: `#/workflows/${TokenExpiryReminderWorkflow.definition.callback_id}`,
  inputs: {
    channel: {
      value: REMINDER_CHANNEL_ID,
    },
  },
  schedule: {
    start_time: nextMondayStart(),
    timezone: "America/New_York",
    frequency: {
      type: "weekly",
      on_days: ["Monday"],
      repeats_every: 1,
    },
  },
};

export default tokenExpiryReminderTrigger;
