import { SlackFunctionTester } from "deno-slack-sdk/mod.ts";
import {
  assertEquals,
  assertMatch,
  assertStrictEquals,
  assertStringIncludes,
} from "@std/assert";
import { stub } from "@std/testing/mock";
import CreateCompassAlertFunction from "./create_compass_alert.ts";

const { createContext } = SlackFunctionTester("create_compass_alert");

Deno.test(
  "CreateCompassAlert calls Compass alert when env vars provided",
  async () => {
    const compassCloudId = "abc123";
    const compassEmail = "user@example.com";
    const compassToken = "apitoken";
    const compassResponseBody = { alertId: "alert-1" };

    using fetchStub = stub(
      globalThis,
      "fetch",
      async (input: string | URL | Request, init?: RequestInit) => {
        const request = input instanceof Request
          ? input
          : new Request(input, init);

        const expectedCompassUrl =
          `https://api.atlassian.com/compass/cloud/${compassCloudId}/ops/v1/alerts`;
        assertStrictEquals(request.url, expectedCompassUrl);
        assertStrictEquals(request.method, "POST");

        const authHeader = request.headers.get("Authorization");
        assertMatch(authHeader ?? "", /^Basic /);
        const encoded = (authHeader ?? "").replace("Basic ", "");
        const decoded = atob(encoded);
        assertStrictEquals(decoded, `${compassEmail}:${compassToken}`);

        const bodyJson = await request.json();
        assertEquals(bodyJson.source, "Slack Workflow");
        assertEquals(
          bodyJson.message,
          "Custom compass message",
        );
        assertEquals(bodyJson.tags, ["slack", "automation"]);

        return new Response(JSON.stringify(compassResponseBody), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    );

    const inputs = {
      alertMessage: "Custom compass message",
      requestedBy: "U123456",
      priority: "Site Down",
    };

    const env = {
      COMPASS_CLOUD_ID: compassCloudId,
      COMPASS_EMAIL: compassEmail,
      COMPASS_API_TOKEN: compassToken,
    };

    const { outputs, error } = await CreateCompassAlertFunction(
      createContext({ inputs, env }),
    );

    assertEquals(error, undefined);
    assertEquals(outputs?.success, true);
    assertEquals(outputs?.data?.message, undefined); // Message from API call is gone
    // Check if compass response data is passed through if that's what the function does.
    // The function returns data: data (from response.json())
    // So outputs.data should be compassResponseBody
    assertEquals(outputs?.data, compassResponseBody);

    assertEquals(fetchStub.calls.length, 1);
  },
);

Deno.test(
  "CreateCompassAlert includes responder team when provided",
  async () => {
    const compassCloudId = "abc123";
    const compassEmail = "user@example.com";
    const compassToken = "apitoken";
    const responderTeamId = "team-123";
    const compassResponseBody = { alertId: "alert-1" };

    using fetchStub = stub(
      globalThis,
      "fetch",
      async (input: string | URL | Request, init?: RequestInit) => {
        const request = input instanceof Request
          ? input
          : new Request(input, init);

        const bodyJson = await request.json();
        // Verify responders are included properly
        assertEquals(bodyJson.responders, [{
          type: "team",
          id: responderTeamId,
        }]);

        return new Response(JSON.stringify(compassResponseBody), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    );

    const inputs = {
      alertMessage: "Alert with responder",
      requestedBy: "U123456",
      priority: "Site Down",
      responderTeamId: responderTeamId,
    };

    const env = {
      COMPASS_CLOUD_ID: compassCloudId,
      COMPASS_EMAIL: compassEmail,
      COMPASS_API_TOKEN: compassToken,
    };

    const { outputs, error } = await CreateCompassAlertFunction(
      createContext({ inputs, env }),
    );

    assertEquals(error, undefined);
    assertEquals(outputs?.success, true);
    assertEquals(fetchStub.calls.length, 1);
  },
);

Deno.test(
  "CreateCompassAlert reports the status of a non-JSON failure response",
  async () => {
    using _fetchStub = stub(
      globalThis,
      "fetch",
      () => Promise.resolve(new Response("Unauthorized", { status: 401 })),
    );
    using errorStub = stub(console, "error");

    const result = await CreateCompassAlertFunction(
      createContext({
        inputs: {
          alertMessage: "Plain text failure",
          requestedBy: "U123456",
          priority: "Site Down",
        },
        env: {
          COMPASS_CLOUD_ID: "abc123",
          COMPASS_EMAIL: "user@example.com",
          COMPASS_API_TOKEN: "apitoken",
        },
      }),
    );

    assertEquals(result.outputs?.success, false);
    assertEquals(result.outputs?.status, 401);
    assertEquals(result.outputs?.data, { text: "Unauthorized" });
    assertEquals(
      result.outputs?.error,
      "Compass API call failed with status 401",
    );

    const logged = errorStub.calls.map((call) => call.args.join(" ")).join(
      "\n",
    );
    assertStringIncludes(logged, "status 401");
    assertStringIncludes(logged, "Unauthorized");
  },
);
