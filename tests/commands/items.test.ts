import { describe, it, expect, vi, beforeEach } from "vitest";
import type { LocalContext } from "../../src/context";

// Create mock functions
const mockListItems = vi.fn();
const mockGetItem = vi.fn();
const mockGetItemByCounter = vi.fn();
const mockGetItemByUuid = vi.fn();

// Mock the rollbar-client module with a class so `new RollbarClient(...)` works
vi.mock("../../src/lib/rollbar-client.js", () => {
    const MockRollbarClient = vi.fn(function (this: Record<string, unknown>) {
        this["listItems"] = mockListItems;
        this["getItem"] = mockGetItem;
        this["getItemByCounter"] = mockGetItemByCounter;
        this["getItemByUuid"] = mockGetItemByUuid;
    });
    return { RollbarClient: MockRollbarClient };
});

import { list, get, getByCounter, getByUuid } from "../../src/commands/items/impl.js";
import { RollbarClient } from "../../src/lib/rollbar-client.js";

function createMockContext(rollbarOverrides = {}) {
    const mockWrite = vi.fn();
    return {
        process: {
            stdout: { write: mockWrite },
            env: {},
        } as unknown as NodeJS.Process,
        rollbar: {
            listItems: mockListItems,
            getItem: mockGetItem,
            getItemByCounter: mockGetItemByCounter,
            getItemByUuid: mockGetItemByUuid,
            ...rollbarOverrides,
        } as unknown as LocalContext["rollbar"],
        os: {} as LocalContext["os"],
        fs: {} as LocalContext["fs"],
        path: {} as LocalContext["path"],
        mockWrite,
    };
}

describe("items commands", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // -------------------------------------------------------------------
    // list
    // -------------------------------------------------------------------
    describe("list", () => {
        it("calls listItems with provided flags and writes JSON to stdout", async () => {
            const ctx = createMockContext();
            const mockResult = { items: [{ id: 1, title: "TestError" }], page: 1 };
            mockListItems.mockResolvedValueOnce(mockResult);

            await list.call(ctx, {
                status: "active",
                level: "error",
                environment: "production",
                limit: 10,
                page: 2,
            });

            expect(mockListItems).toHaveBeenCalledWith({
                status: "active",
                level: "error",
                environment: "production",
                limit: 10,
                page: 2,
            });
            expect(ctx.mockWrite).toHaveBeenCalledTimes(1);
            const output = ctx.mockWrite.mock.calls[0]![0] as string;
            expect(JSON.parse(output)).toEqual(mockResult);
        });

        it("calls listItems with default flags when optionals are omitted", async () => {
            const ctx = createMockContext();
            const mockResult = { items: [], page: 1 };
            mockListItems.mockResolvedValueOnce(mockResult);

            await list.call(ctx, { limit: 20, page: 1 });

            expect(mockListItems).toHaveBeenCalledWith({
                status: undefined,
                level: undefined,
                environment: undefined,
                limit: 20,
                page: 1,
            });
        });

        it("creates a new RollbarClient when token flag is provided", async () => {
            const ctx = createMockContext();
            mockListItems.mockResolvedValueOnce({ items: [] });

            await list.call(ctx, { limit: 20, page: 1, token: "override-token" });

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "override-token" });
        });

        it("uses this.rollbar when no token flag is provided", async () => {
            const ctx = createMockContext();
            mockListItems.mockResolvedValueOnce({ items: [] });

            await list.call(ctx, { limit: 20, page: 1 });

            // RollbarClient constructor should not have been called (only from vi.mock setup)
            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockListItems).toHaveBeenCalledTimes(1);
        });
    });

    // -------------------------------------------------------------------
    // get
    // -------------------------------------------------------------------
    describe("get", () => {
        it("calls getItem with the provided id and writes JSON to stdout", async () => {
            const ctx = createMockContext();
            const mockItem = { id: 42, title: "SomeError", status: "active" };
            mockGetItem.mockResolvedValueOnce(mockItem);

            await get.call(ctx, {}, 42);

            expect(mockGetItem).toHaveBeenCalledWith(42);
            expect(ctx.mockWrite).toHaveBeenCalledTimes(1);
            const output = ctx.mockWrite.mock.calls[0]![0] as string;
            expect(JSON.parse(output)).toEqual(mockItem);
        });

        it("creates a new RollbarClient when token flag is provided", async () => {
            const ctx = createMockContext();
            mockGetItem.mockResolvedValueOnce({ id: 42 });

            await get.call(ctx, { token: "my-token" }, 42);

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "my-token" });
        });

        it("uses this.rollbar when no token flag is provided", async () => {
            const ctx = createMockContext();
            mockGetItem.mockResolvedValueOnce({ id: 42 });

            await get.call(ctx, {}, 42);

            expect(RollbarClient).not.toHaveBeenCalled();
        });
    });

    // -------------------------------------------------------------------
    // getByCounter
    // -------------------------------------------------------------------
    describe("getByCounter", () => {
        it("calls getItemByCounter with the provided counter and writes JSON to stdout", async () => {
            const ctx = createMockContext();
            const mockItem = { id: 1, counter: 100, title: "CounterBug" };
            mockGetItemByCounter.mockResolvedValueOnce(mockItem);

            await getByCounter.call(ctx, {}, 100);

            expect(mockGetItemByCounter).toHaveBeenCalledWith(100);
            expect(ctx.mockWrite).toHaveBeenCalledTimes(1);
            const output = ctx.mockWrite.mock.calls[0]![0] as string;
            expect(JSON.parse(output)).toEqual(mockItem);
        });

        it("creates a new RollbarClient when token flag is provided", async () => {
            const ctx = createMockContext();
            mockGetItemByCounter.mockResolvedValueOnce({ id: 1, counter: 100 });

            await getByCounter.call(ctx, { token: "counter-token" }, 100);

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "counter-token" });
        });

        it("uses this.rollbar when no token flag is provided", async () => {
            const ctx = createMockContext();
            mockGetItemByCounter.mockResolvedValueOnce({ id: 1, counter: 100 });

            await getByCounter.call(ctx, {}, 100);

            expect(RollbarClient).not.toHaveBeenCalled();
        });
    });

    // -------------------------------------------------------------------
    // getByUuid
    // -------------------------------------------------------------------
    describe("getByUuid", () => {
        it("calls getItemByUuid with the provided uuid and writes JSON to stdout", async () => {
            const ctx = createMockContext();
            const uuid = "550e8400-e29b-41d4-a716-446655440000";
            const mockItem = { id: 7, title: "UUID item" };
            mockGetItemByUuid.mockResolvedValueOnce(mockItem);

            await getByUuid.call(ctx, {}, uuid);

            expect(mockGetItemByUuid).toHaveBeenCalledWith(uuid);
            expect(ctx.mockWrite).toHaveBeenCalledTimes(1);
            const output = ctx.mockWrite.mock.calls[0]![0] as string;
            expect(JSON.parse(output)).toEqual(mockItem);
        });

        it("creates a new RollbarClient when token flag is provided", async () => {
            const ctx = createMockContext();
            mockGetItemByUuid.mockResolvedValueOnce({ id: 7 });

            await getByUuid.call(ctx, { token: "uuid-token" }, "some-uuid");

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "uuid-token" });
        });

        it("uses this.rollbar when no token flag is provided", async () => {
            const ctx = createMockContext();
            mockGetItemByUuid.mockResolvedValueOnce({ id: 7 });

            await getByUuid.call(ctx, {}, "some-uuid");

            expect(RollbarClient).not.toHaveBeenCalled();
        });
    });
});
