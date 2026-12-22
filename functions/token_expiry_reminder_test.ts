import { SlackFunctionTester } from "deno-slack-sdk/mod.ts";
import { assertEquals, assertStringIncludes } from "@std/assert";
import { stub } from "@std/testing/mock";
import { FakeTime } from "@std/testing/time";
import TokenExpiryReminderFunction, {
  daysUntil,
  TOKEN_URL,
} from "./token_expiry_reminder.ts";

const { createContext } = SlackFunctionTester("token_expiry_reminder");

/** Stubs the Slack API and records the text of each posted message */
function stubSlack(posted: string[]) {
  return stub(
    globalThis,
    "fetch",
    async (input: string | URL | Request, init?: RequestInit) => {
      const request = input instanceof Request
        ? input
        : new Request(input, init);
      assertEquals(request.url, "https://slack.com/api/chat.postMessage");
      const params = new URLSearchParams(await request.text());
      assertEquals(params.get("channel"), "C123");
      posted.push(params.get("text") ?? "");
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
  );
}

async function run(today: string, env: Record<string, string>) {
  using _time = new FakeTime(new Date(`${today}T15:00:00Z`));
  const posted: string[] = [];
  using _fetch = stubSlack(posted);
  const result = await TokenExpiryReminderFunction(
    createContext({ inputs: { channel: "C123" }, env }),
  );
  return { posted, result };
}

Deno.test("daysUntil counts whole days and rejects bad dates", () => {
  const now = new Date("2027-11-10T23:30:00Z");
  assertEquals(daysUntil("2027-12-22", now), 42);
  assertEquals(daysUntil("2027-11-10", now), 0);
  assertEquals(daysUntil("2027-11-09", now), -1);
  assertEquals(daysUntil("12/22/2027", now), undefined);
  assertEquals(daysUntil("2027-02-30", now), undefined);
  assertEquals(daysUntil("", now), undefined);
});

Deno.test("no reminder more than six weeks before expiry", async () => {
  const { posted, result } = await run("2027-11-08", {
    COMPASS_API_TOKEN_EXPIRES: "2027-12-22",
  });
  assertEquals(posted, []);
  assertEquals(result.outputs, { reminded: false, daysLeft: 44 });
});

Deno.test("weekly Monday runs give six reminders before expiry", async () => {
  const mondays = [
    "2027-11-08",
    "2027-11-15",
    "2027-11-22",
    "2027-11-29",
    "2027-12-06",
    "2027-12-13",
    "2027-12-20",
  ];
  let reminders = 0;
  for (const monday of mondays) {
    const { posted } = await run(monday, {
      COMPASS_API_TOKEN_EXPIRES: "2027-12-22",
    });
    reminders += posted.length;
  }
  assertEquals(reminders, 6);
});

Deno.test("reminder includes the guide and token URL", async () => {
  const { posted, result } = await run("2027-11-15", {
    COMPASS_API_TOKEN_EXPIRES: "2027-12-22",
    COMPASS_EMAIL: "user@example.com",
  });
  assertEquals(result.outputs, { reminded: true, daysLeft: 37 });
  assertEquals(posted.length, 1);
  const text = posted[0];
  assertStringIncludes(text, "expires in 37 days (2027-12-22)");
  assertStringIncludes(text, TOKEN_URL);
  assertStringIncludes(text, "slack env add COMPASS_API_TOKEN <new-token>");
  assertStringIncludes(text, "slack env add COMPASS_EMAIL");
  assertStringIncludes(text, "slack env add COMPASS_API_TOKEN_EXPIRES");
  assertStringIncludes(text, "user@example.com");
});

Deno.test("keeps reminding after the token has expired", async () => {
  const { posted } = await run("2027-12-27", {
    COMPASS_API_TOKEN_EXPIRES: "2027-12-22",
  });
  assertEquals(posted.length, 1);
  assertStringIncludes(posted[0], "expired on 2027-12-22");
});

Deno.test("warns when the expiry date is missing", async () => {
  const { posted, result } = await run("2027-01-04", {});
  assertEquals(posted.length, 1);
  assertStringIncludes(posted[0], "COMPASS_API_TOKEN_EXPIRES");
  assertStringIncludes(posted[0], "not set");
  assertEquals(result.outputs?.reminded, true);
});
