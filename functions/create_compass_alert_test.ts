import { SlackFunctionTester } from "deno-slack-sdk/mod.ts";
import {
  assertEquals,
  assertFalse,
  assertMatch,
  assertStrictEquals,
} from "@std/assert";
import { stub } from "@std/testing/mock";
import CreateCompassAlertFunction from "./create_compass_alert.ts";

const { createContext } = SlackFunctionTester("create_compass_alert");

Deno.test(
  "CreateCompassAlert calls remote API and Compass alert when env vars provided",
  async () => {
    const apiUrl = "https://api.example.com/data";
    const compassCloudId = "abc123";
    const compassEmail = "user@example.com";
    const compassToken = "apitoken";
    const apiResponseBody = { message: "Remote call succeeded" };
    const compassResponseBody = { alertId: "alert-1" };

    using fetchStub = stub(
      globalThis,
      "fetch",
      async (input: string | URL | Request, init?: RequestInit) => {
        const request = input instanceof Request
          ? input
          : new Request(input, init);

        if (request.url === apiUrl) {
          assertStrictEquals(request.method, "POST");
          assertEquals(
            request.headers.get("Authorization"),
            "Bearer secret-key",
          );
          assertEquals(
            request.headers.get("Content-Type"),
            "application/json",
          );
          const bodyText = await request.text();
          assertEquals(bodyText, `{"payload":true}`);

          return new Response(JSON.stringify(apiResponseBody), {
            status: 201,
            headers: { "content-type": "application/json" },
          });
        }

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
        assertMatch(
          bodyJson.description,
          /Remote call succeeded/,
        );

        return new Response(JSON.stringify(compassResponseBody), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    );

    const inputs = {
      apiUrl,
      method: "POST",
      body: JSON.stringify({ payload: true }),
      apiKey: "secret-key",
      alertMessage: "Custom compass message",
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
    assertEquals(outputs?.status, 201);
    assertEquals(outputs?.success, true);
    assertEquals(outputs?.error, undefined);
    assertEquals(outputs?.data?.message, apiResponseBody.message);
    assertEquals(outputs?.data?.compass?.success, true);
    assertEquals(outputs?.data?.compass?.status, 200);
    assertEquals(outputs?.data?.compass?.response, compassResponseBody);
    assertFalse(Boolean(outputs?.data?.compass?.error));

    assertEquals(fetchStub.calls.length, 2);
  },
);
