import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { RollbarClient } from "../../src/lib/rollbar-client.js";

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function mockFetchResponse(data: unknown, status = 200) {
    const body = JSON.stringify(data);
    mockFetch.mockResolvedValueOnce({
        ok: status >= 200 && status < 300,
        status,
        statusText: status === 200 ? "OK" : "Error",
        json: () => Promise.resolve(data),
        text: () => Promise.resolve(body),
    });
}

const BASE_URL = "https://api.rollbar.com/api/1";

describe("RollbarClient", () => {
    const originalEnv = process.env;

    beforeEach(() => {
        mockFetch.mockReset();
        process.env = { ...originalEnv };
        // Clear any rollbar env vars that might leak from the real env
        delete process.env["ROLLBAR_PROJECT_TOKEN"];
        delete process.env["ROLLBAR_ACCOUNT_TOKEN"];
        delete process.env["ROLLBAR_PROJECT_ID"];
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    // ---------------------------------------------------------------
    // Constructor / config
    // ---------------------------------------------------------------
    describe("constructor / config", () => {
        it("uses explicitly provided tokens", async () => {
            const client = new RollbarClient({
                projectToken: "proj-tok",
                accountToken: "acct-tok",
            });

            mockFetchResponse({ err: 0, result: { items: [] } });
            await client.listItems();

            const [, init] = mockFetch.mock.calls[0]!;
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ "X-Rollbar-Access-Token": "proj-tok" }),
            );
        });

        it("falls back to ROLLBAR_PROJECT_TOKEN env var", async () => {
            process.env["ROLLBAR_PROJECT_TOKEN"] = "env-proj-tok";

            const client = new RollbarClient();
            mockFetchResponse({ err: 0, result: { items: [] } });
            await client.listItems();

            const [, init] = mockFetch.mock.calls[0]!;
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ "X-Rollbar-Access-Token": "env-proj-tok" }),
            );
        });

        it("falls back to ROLLBAR_ACCOUNT_TOKEN env var", async () => {
            process.env["ROLLBAR_ACCOUNT_TOKEN"] = "env-acct-tok";

            const client = new RollbarClient();
            mockFetchResponse({ err: 0, result: [] });
            await client.listProjects();

            const [, init] = mockFetch.mock.calls[0]!;
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ "X-Rollbar-Access-Token": "env-acct-tok" }),
            );
        });

        it("falls back to ROLLBAR_PROJECT_ID env var", async () => {
            process.env["ROLLBAR_PROJECT_TOKEN"] = "tok";
            process.env["ROLLBAR_PROJECT_ID"] = "99999";

            const client = new RollbarClient();
            mockFetchResponse({ err: 0, result: [] });
            await client.listEnvironments();

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toContain("/project/99999/environments");
        });

        it("uses custom baseUrl when provided", async () => {
            const client = new RollbarClient({
                projectToken: "tok",
                baseUrl: "https://custom.rollbar.test/api/1",
            });

            mockFetchResponse({ err: 0, result: { items: [] } });
            await client.listItems();

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toMatch(/^https:\/\/custom\.rollbar\.test\/api\/1/);
        });

        it("uses default baseUrl when not provided", async () => {
            const client = new RollbarClient({ projectToken: "tok" });

            mockFetchResponse({ err: 0, result: { items: [] } });
            await client.listItems();

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toMatch(/^https:\/\/api\.rollbar\.com\/api\/1/);
        });
    });

    // ---------------------------------------------------------------
    // listItems
    // ---------------------------------------------------------------
    describe("listItems", () => {
        it("calls GET /items with no query params", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const responseData = { err: 0, result: { items: [{ id: 1, title: "Test" }] } };
            mockFetchResponse(responseData);

            const result = await client.listItems();

            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/items`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("passes optional query params (status, level, environment, page, limit)", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 0, result: { items: [] } });

            await client.listItems({
                status: "active",
                level: "error",
                environment: "production",
                page: 2,
                limit: 50,
            });

            const [url] = mockFetch.mock.calls[0]!;
            const parsed = new URL(url as string);
            expect(parsed.searchParams.get("status")).toBe("active");
            expect(parsed.searchParams.get("level")).toBe("error");
            expect(parsed.searchParams.get("environment")).toBe("production");
            expect(parsed.searchParams.get("page")).toBe("2");
            expect(parsed.searchParams.get("limit")).toBe("50");
        });

        it("omits undefined query params", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 0, result: { items: [] } });

            await client.listItems({ status: "active" });

            const [url] = mockFetch.mock.calls[0]!;
            const parsed = new URL(url as string);
            expect(parsed.searchParams.has("status")).toBe(true);
            expect(parsed.searchParams.has("level")).toBe(false);
            expect(parsed.searchParams.has("environment")).toBe(false);
            expect(parsed.searchParams.has("page")).toBe(false);
            expect(parsed.searchParams.has("limit")).toBe(false);
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            await expect(client.listItems()).rejects.toThrow(/project.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // getItem
    // ---------------------------------------------------------------
    describe("getItem", () => {
        it("calls GET /item/{id}", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const responseData = { err: 0, result: { id: 42, title: "Bug" } };
            mockFetchResponse(responseData);

            const result = await client.getItem(42);

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/item/42`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            await expect(client.getItem(42)).rejects.toThrow(/project.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // getItemByCounter
    // ---------------------------------------------------------------
    describe("getItemByCounter", () => {
        it("calls GET /item_by_counter/{counter}", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const responseData = { err: 0, result: { id: 1, counter: 100, title: "Counter Bug" } };
            mockFetchResponse(responseData);

            const result = await client.getItemByCounter(100);

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/item_by_counter/100`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({});
            await expect(client.getItemByCounter(100)).rejects.toThrow(/project.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // getItemByUuid
    // ---------------------------------------------------------------
    describe("getItemByUuid", () => {
        it("calls GET /item/{uuid}", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const uuid = "550e8400-e29b-41d4-a716-446655440000";
            const responseData = { err: 0, result: { id: 7, title: "UUID item" } };
            mockFetchResponse(responseData);

            const result = await client.getItemByUuid(uuid);

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/item/${uuid}`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({});
            await expect(client.getItemByUuid("some-uuid")).rejects.toThrow(/project.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // listOccurrences
    // ---------------------------------------------------------------
    describe("listOccurrences", () => {
        it("calls GET /occurrences when no itemId is provided", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const responseData = { err: 0, result: { instances: [{ id: "abc" }] } };
            mockFetchResponse(responseData);

            const result = await client.listOccurrences();

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toMatch(/\/occurrences(\?|$)/);
            expect(result).toEqual(responseData.result);
        });

        it("calls GET /item/{itemId}/instances when itemId is provided", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const responseData = { err: 0, result: { instances: [{ id: "def" }] } };
            mockFetchResponse(responseData);

            const result = await client.listOccurrences({ itemId: 42 });

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toMatch(/\/item\/42\/instances/);
            expect(result).toEqual(responseData.result);
        });

        it("passes optional query params (page, limit)", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 0, result: { instances: [] } });

            await client.listOccurrences({ page: 3, limit: 25 });

            const [url] = mockFetch.mock.calls[0]!;
            const parsed = new URL(url as string);
            expect(parsed.searchParams.get("page")).toBe("3");
            expect(parsed.searchParams.get("limit")).toBe("25");
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            await expect(client.listOccurrences()).rejects.toThrow(/project.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // getOccurrence
    // ---------------------------------------------------------------
    describe("getOccurrence", () => {
        it("calls GET /instance/{id}", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const responseData = { err: 0, result: { id: "occ-123", timestamp: 1000000 } };
            mockFetchResponse(responseData);

            const result = await client.getOccurrence("occ-123");

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/instance/occ-123`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({});
            await expect(client.getOccurrence("occ-123")).rejects.toThrow(/project.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // listProjects
    // ---------------------------------------------------------------
    describe("listProjects", () => {
        it("calls GET /projects with account token", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            const responseData = { err: 0, result: [{ id: 1, name: "My Project" }] };
            mockFetchResponse(responseData);

            const result = await client.listProjects();

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/projects`);
            expect((init as RequestInit).method).toBe("GET");
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ "X-Rollbar-Access-Token": "acct-tok" }),
            );
            expect(result).toEqual(responseData.result);
        });

        it("throws when account token is missing", async () => {
            const client = new RollbarClient({ projectToken: "proj-tok" });
            await expect(client.listProjects()).rejects.toThrow(/account.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // getProject
    // ---------------------------------------------------------------
    describe("getProject", () => {
        it("calls GET /project/{id} with account token", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok", projectId: "5" });
            const responseData = { err: 0, result: { id: 5, name: "Cool Project" } };
            mockFetchResponse(responseData);

            const result = await client.getProject();

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/5`);
            expect((init as RequestInit).method).toBe("GET");
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ "X-Rollbar-Access-Token": "acct-tok" }),
            );
            expect(result).toEqual(responseData.result);
        });

        it("accepts projectId override as argument", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok", projectId: "5" });
            mockFetchResponse({ err: 0, result: { id: 10, name: "Other" } });

            await client.getProject(10);

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/10`);
        });

        it("throws when account token is missing", async () => {
            const client = new RollbarClient({ projectToken: "proj-tok" });
            await expect(client.getProject(5)).rejects.toThrow(/account.*token/i);
        });

        it("throws when projectId is missing", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            await expect(client.getProject()).rejects.toThrow(/project.*id/i);
        });
    });

    // ---------------------------------------------------------------
    // listEnvironments
    // ---------------------------------------------------------------
    describe("listEnvironments", () => {
        it("calls GET /project/{id}/environments using configured projectId", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            const responseData = { err: 0, result: [{ id: 1, name: "production" }] };
            mockFetchResponse(responseData);

            const result = await client.listEnvironments();

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/123/environments`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("accepts projectId override as argument", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            mockFetchResponse({ err: 0, result: [] });

            await client.listEnvironments("456");

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/456/environments`);
        });

        it("accepts numeric projectId as argument", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            mockFetchResponse({ err: 0, result: [] });

            await client.listEnvironments(789);

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/789/environments`);
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            await expect(client.listEnvironments()).rejects.toThrow(/project.*token/i);
        });

        it("throws when projectId is missing", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            await expect(client.listEnvironments()).rejects.toThrow(/project.*id/i);
        });
    });

    // ---------------------------------------------------------------
    // listUsers
    // ---------------------------------------------------------------
    describe("listUsers", () => {
        it("calls GET /users with account token", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            const responseData = { err: 0, result: [{ id: 1, username: "admin" }] };
            mockFetchResponse(responseData);

            const result = await client.listUsers();

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/users`);
            expect((init as RequestInit).method).toBe("GET");
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ "X-Rollbar-Access-Token": "acct-tok" }),
            );
            expect(result).toEqual(responseData.result);
        });

        it("throws when account token is missing", async () => {
            const client = new RollbarClient({ projectToken: "proj-tok" });
            await expect(client.listUsers()).rejects.toThrow(/account.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // getUser
    // ---------------------------------------------------------------
    describe("getUser", () => {
        it("calls GET /user/{id} with account token", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            const responseData = { err: 0, result: { id: 7, username: "spenser" } };
            mockFetchResponse(responseData);

            const result = await client.getUser(7);

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/user/7`);
            expect((init as RequestInit).method).toBe("GET");
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ "X-Rollbar-Access-Token": "acct-tok" }),
            );
            expect(result).toEqual(responseData.result);
        });

        it("throws when account token is missing", async () => {
            const client = new RollbarClient({ projectToken: "proj-tok" });
            await expect(client.getUser(7)).rejects.toThrow(/account.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // listDeploys
    // ---------------------------------------------------------------
    describe("listDeploys", () => {
        it("calls GET /project/{id}/deploys using configured projectId", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            const responseData = { err: 0, result: { deploys: [{ id: 1, revision: "abc" }] } };
            mockFetchResponse(responseData);

            const result = await client.listDeploys();

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/123/deploys`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("accepts projectId override in options", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            mockFetchResponse({ err: 0, result: { deploys: [] } });

            await client.listDeploys({ projectId: "789" });

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/789/deploys`);
        });

        it("accepts numeric projectId override", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            mockFetchResponse({ err: 0, result: { deploys: [] } });

            await client.listDeploys({ projectId: 456 });

            const [url] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/project/456/deploys`);
        });

        it("passes optional query params (page, limit)", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            mockFetchResponse({ err: 0, result: { deploys: [] } });

            await client.listDeploys({ page: 1, limit: 10 });

            const [url] = mockFetch.mock.calls[0]!;
            const parsed = new URL(url as string);
            expect(parsed.searchParams.get("page")).toBe("1");
            expect(parsed.searchParams.get("limit")).toBe("10");
        });

        it("passes environment query param", async () => {
            const client = new RollbarClient({ projectToken: "tok", projectId: "123" });
            mockFetchResponse({ err: 0, result: { deploys: [] } });

            await client.listDeploys({ environment: "production" });

            const [url] = mockFetch.mock.calls[0]!;
            const parsed = new URL(url as string);
            expect(parsed.searchParams.get("environment")).toBe("production");
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({ accountToken: "acct-tok" });
            await expect(client.listDeploys()).rejects.toThrow(/project.*token/i);
        });

        it("throws when projectId is missing", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            await expect(client.listDeploys()).rejects.toThrow(/project.*id/i);
        });
    });

    // ---------------------------------------------------------------
    // getDeploy
    // ---------------------------------------------------------------
    describe("getDeploy", () => {
        it("calls GET /deploy/{id}", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            const responseData = { err: 0, result: { id: 55, revision: "deadbeef" } };
            mockFetchResponse(responseData);

            const result = await client.getDeploy(55);

            const [url, init] = mockFetch.mock.calls[0]!;
            expect(url).toBe(`${BASE_URL}/deploy/55`);
            expect((init as RequestInit).method).toBe("GET");
            expect(result).toEqual(responseData.result);
        });

        it("throws when project token is missing", async () => {
            const client = new RollbarClient({});
            await expect(client.getDeploy(55)).rejects.toThrow(/project.*token/i);
        });
    });

    // ---------------------------------------------------------------
    // Error handling
    // ---------------------------------------------------------------
    describe("error handling", () => {
        it("throws on HTTP error response", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 1, message: "Unauthorized" }, 401);

            await expect(client.listItems()).rejects.toThrow();
        });

        it("includes status code in error for non-OK responses", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 1, message: "Not Found" }, 404);

            await expect(client.getItem(9999)).rejects.toThrow(/404/);
        });

        it("includes error message from API response body when available", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 1, message: "Access token not found" }, 403);

            await expect(client.listItems()).rejects.toThrow(/access token not found/i);
        });

        it("throws descriptive error when no project token is configured", async () => {
            const client = new RollbarClient({});
            await expect(client.listItems()).rejects.toThrow(/project.*token/i);
        });

        it("throws descriptive error when no account token is configured", async () => {
            const client = new RollbarClient({});
            await expect(client.listProjects()).rejects.toThrow(/account.*token/i);
        });

        it("handles err field in response even with 200 status", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 1, message: "Something went wrong" }, 200);

            await expect(client.listItems()).rejects.toThrow(/something went wrong/i);
        });

        it("sets Accept header to application/json", async () => {
            const client = new RollbarClient({ projectToken: "tok" });
            mockFetchResponse({ err: 0, result: { items: [] } });

            await client.listItems();

            const [, init] = mockFetch.mock.calls[0]!;
            expect((init as RequestInit).headers).toEqual(
                expect.objectContaining({ Accept: "application/json" }),
            );
        });
    });
});
