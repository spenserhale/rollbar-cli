import { describe, it, expect, vi, beforeEach } from "vitest";

const mockListUsers = vi.fn();
const mockGetUser = vi.fn();

vi.mock("../../src/lib/rollbar-client.js", () => ({
    RollbarClient: vi.fn().mockImplementation(function () {
        return {
            listUsers: mockListUsers,
            getUser: mockGetUser,
        };
    }),
}));

import { RollbarClient } from "../../src/lib/rollbar-client.js";
import { list, get } from "../../src/commands/users/impl.js";

function createMockContext(rollbarOverrides: Record<string, unknown> = {}) {
    return {
        process: {
            stdout: { write: vi.fn() },
            stderr: { write: vi.fn() },
        },
        rollbar: {
            listUsers: mockListUsers,
            getUser: mockGetUser,
            ...rollbarOverrides,
        },
    };
}

describe("users commands", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("list", () => {
        it("should call listUsers and write JSON to stdout", async () => {
            const users = [{ id: 1, username: "admin" }];
            mockListUsers.mockResolvedValueOnce(users);

            const ctx = createMockContext();
            await list.call(ctx as never, {});

            expect(mockListUsers).toHaveBeenCalledOnce();
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(users, null, 2) + "\n",
            );
        });

        it("should create a new RollbarClient with accountToken when token flag is provided", async () => {
            mockListUsers.mockResolvedValueOnce([]);

            const ctx = createMockContext();
            await list.call(ctx as never, { token: "acct-tok" });

            expect(RollbarClient).toHaveBeenCalledWith({ accountToken: "acct-tok" });
            expect(mockListUsers).toHaveBeenCalledOnce();
        });

        it("should use context rollbar client when no token flag is provided", async () => {
            mockListUsers.mockResolvedValueOnce([]);

            const ctx = createMockContext();
            await list.call(ctx as never, {});

            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockListUsers).toHaveBeenCalledOnce();
        });
    });

    describe("get", () => {
        it("should call getUser with the user ID and write JSON to stdout", async () => {
            const user = { id: 7, username: "spenser" };
            mockGetUser.mockResolvedValueOnce(user);

            const ctx = createMockContext();
            await get.call(ctx as never, {}, 7);

            expect(mockGetUser).toHaveBeenCalledWith(7);
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(user, null, 2) + "\n",
            );
        });

        it("should create a new RollbarClient with accountToken when token flag is provided", async () => {
            mockGetUser.mockResolvedValueOnce({ id: 1 });

            const ctx = createMockContext();
            await get.call(ctx as never, { token: "acct-tok" }, 1);

            expect(RollbarClient).toHaveBeenCalledWith({ accountToken: "acct-tok" });
            expect(mockGetUser).toHaveBeenCalledWith(1);
        });

        it("should use context rollbar client when no token flag is provided", async () => {
            mockGetUser.mockResolvedValueOnce({ id: 5 });

            const ctx = createMockContext();
            await get.call(ctx as never, {}, 5);

            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockGetUser).toHaveBeenCalledWith(5);
        });
    });
});
