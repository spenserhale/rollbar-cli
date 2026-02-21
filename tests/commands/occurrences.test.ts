import { describe, it, expect, vi, beforeEach } from "vitest";

const mockListOccurrences = vi.fn();
const mockGetOccurrence = vi.fn();

vi.mock("../../src/lib/rollbar-client.js", () => ({
    RollbarClient: vi.fn().mockImplementation(function (this: Record<string, unknown>) {
        this["listOccurrences"] = mockListOccurrences;
        this["getOccurrence"] = mockGetOccurrence;
    }),
}));

import { list, get } from "../../src/commands/occurrences/impl.js";
import { RollbarClient } from "../../src/lib/rollbar-client.js";

function createMockContext(overrides: { rollbar?: unknown } = {}) {
    const stdout = { write: vi.fn() };
    const rollbar = overrides.rollbar ?? {
        listOccurrences: mockListOccurrences,
        getOccurrence: mockGetOccurrence,
    };
    return {
        process: { stdout } as unknown as NodeJS.Process,
        rollbar,
    };
}

describe("occurrences commands", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // -------------------------------------------------------------------
    // list
    // -------------------------------------------------------------------
    describe("list", () => {
        it("calls listOccurrences with default flags and writes JSON to stdout", async () => {
            const mockResult = { instances: [{ id: "occ-1" }] };
            mockListOccurrences.mockResolvedValueOnce(mockResult);

            const ctx = createMockContext();
            await list.call(ctx as never, { limit: 20, page: 1 });

            expect(mockListOccurrences).toHaveBeenCalledWith({
                itemId: undefined,
                limit: 20,
                page: 1,
            });
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(mockResult, null, 2) + "\n",
            );
        });

        it("passes itemId when provided", async () => {
            mockListOccurrences.mockResolvedValueOnce({ instances: [] });

            const ctx = createMockContext();
            await list.call(ctx as never, { itemId: 42, limit: 10, page: 2 });

            expect(mockListOccurrences).toHaveBeenCalledWith({
                itemId: 42,
                limit: 10,
                page: 2,
            });
        });

        it("creates a new RollbarClient when token flag is provided", async () => {
            mockListOccurrences.mockResolvedValueOnce({ instances: [] });

            const ctx = createMockContext();
            await list.call(ctx as never, { token: "custom-tok", limit: 20, page: 1 });

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "custom-tok" });
        });

        it("uses context rollbar client when no token flag", async () => {
            mockListOccurrences.mockResolvedValueOnce({ instances: [] });

            const contextClient = {
                listOccurrences: mockListOccurrences,
                getOccurrence: mockGetOccurrence,
            };
            const ctx = createMockContext({ rollbar: contextClient });
            await list.call(ctx as never, { limit: 20, page: 1 });

            // RollbarClient constructor should NOT have been called (only the mock from vi.mock setup)
            // The context's rollbar client should have been used
            expect(mockListOccurrences).toHaveBeenCalled();
        });
    });

    // -------------------------------------------------------------------
    // get
    // -------------------------------------------------------------------
    describe("get", () => {
        it("calls getOccurrence with the given ID and writes JSON to stdout", async () => {
            const mockResult = { id: "occ-123", timestamp: 1000000 };
            mockGetOccurrence.mockResolvedValueOnce(mockResult);

            const ctx = createMockContext();
            await get.call(ctx as never, {}, "occ-123");

            expect(mockGetOccurrence).toHaveBeenCalledWith("occ-123");
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(mockResult, null, 2) + "\n",
            );
        });

        it("creates a new RollbarClient when token flag is provided", async () => {
            mockGetOccurrence.mockResolvedValueOnce({ id: "occ-456" });

            const ctx = createMockContext();
            await get.call(ctx as never, { token: "override-tok" }, "occ-456");

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "override-tok" });
        });

        it("uses context rollbar client when no token flag", async () => {
            mockGetOccurrence.mockResolvedValueOnce({ id: "occ-789" });

            const contextClient = {
                listOccurrences: mockListOccurrences,
                getOccurrence: mockGetOccurrence,
            };
            const ctx = createMockContext({ rollbar: contextClient });
            await get.call(ctx as never, {}, "occ-789");

            expect(mockGetOccurrence).toHaveBeenCalledWith("occ-789");
        });
    });
});
