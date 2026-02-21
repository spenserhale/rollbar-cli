import { describe, it, expect, vi, beforeEach } from "vitest";

const mockListEnvironments = vi.fn();

vi.mock("../../src/lib/rollbar-client.js", () => ({
    RollbarClient: vi.fn().mockImplementation(function () {
        return {
            listEnvironments: mockListEnvironments,
        };
    }),
}));

import { RollbarClient } from "../../src/lib/rollbar-client.js";
import { list } from "../../src/commands/environments/impl.js";

function createMockContext(rollbarOverrides: Record<string, unknown> = {}) {
    return {
        process: {
            stdout: { write: vi.fn() },
            stderr: { write: vi.fn() },
        },
        rollbar: {
            listEnvironments: mockListEnvironments,
            ...rollbarOverrides,
        },
    };
}

describe("environments commands", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("list", () => {
        it("should call listEnvironments and write JSON to stdout", async () => {
            const envs = [{ id: 1, name: "production" }];
            mockListEnvironments.mockResolvedValueOnce(envs);

            const ctx = createMockContext();
            await list.call(ctx as never, {});

            expect(mockListEnvironments).toHaveBeenCalledWith(undefined);
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(envs, null, 2) + "\n",
            );
        });

        it("should pass projectId to listEnvironments", async () => {
            mockListEnvironments.mockResolvedValueOnce([]);

            const ctx = createMockContext();
            await list.call(ctx as never, { projectId: 123 });

            expect(mockListEnvironments).toHaveBeenCalledWith(123);
        });

        it("should create a new RollbarClient when token flag is provided", async () => {
            mockListEnvironments.mockResolvedValueOnce([]);

            const ctx = createMockContext();
            await list.call(ctx as never, { token: "custom-tok" });

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "custom-tok" });
            expect(mockListEnvironments).toHaveBeenCalledOnce();
        });

        it("should use context rollbar client when no token flag is provided", async () => {
            mockListEnvironments.mockResolvedValueOnce([]);

            const ctx = createMockContext();
            await list.call(ctx as never, {});

            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockListEnvironments).toHaveBeenCalledOnce();
        });
    });
});
