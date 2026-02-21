import { describe, it, expect, vi, beforeEach } from "vitest";

const mockListDeploys = vi.fn();
const mockGetDeploy = vi.fn();

vi.mock("../../src/lib/rollbar-client.js", () => ({
    RollbarClient: vi.fn().mockImplementation(function () {
        return {
            listDeploys: mockListDeploys,
            getDeploy: mockGetDeploy,
        };
    }),
}));

import { RollbarClient } from "../../src/lib/rollbar-client.js";
import { list, get } from "../../src/commands/deploys/impl.js";

function createMockContext(rollbarOverrides: Record<string, unknown> = {}) {
    return {
        process: {
            stdout: { write: vi.fn() },
            stderr: { write: vi.fn() },
        },
        rollbar: {
            listDeploys: mockListDeploys,
            getDeploy: mockGetDeploy,
            ...rollbarOverrides,
        },
    };
}

describe("deploys commands", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("list", () => {
        it("should call listDeploys with provided flags and write JSON to stdout", async () => {
            const deploys = { deploys: [{ id: 1, revision: "abc" }] };
            mockListDeploys.mockResolvedValueOnce(deploys);

            const ctx = createMockContext();
            await list.call(ctx as never, { limit: 20, page: 1 });

            expect(mockListDeploys).toHaveBeenCalledWith({
                projectId: undefined,
                environment: undefined,
                limit: 20,
                page: 1,
            });
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(deploys, null, 2) + "\n",
            );
        });

        it("should pass optional flags to listDeploys", async () => {
            mockListDeploys.mockResolvedValueOnce({ deploys: [] });

            const ctx = createMockContext();
            await list.call(ctx as never, {
                projectId: 42,
                environment: "production",
                limit: 10,
                page: 2,
            });

            expect(mockListDeploys).toHaveBeenCalledWith({
                projectId: 42,
                environment: "production",
                limit: 10,
                page: 2,
            });
        });

        it("should create a new RollbarClient when token flag is provided", async () => {
            mockListDeploys.mockResolvedValueOnce({ deploys: [] });

            const ctx = createMockContext();
            await list.call(ctx as never, { token: "custom-tok", limit: 20, page: 1 });

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "custom-tok" });
            expect(mockListDeploys).toHaveBeenCalledOnce();
        });

        it("should use context rollbar client when no token flag is provided", async () => {
            mockListDeploys.mockResolvedValueOnce({ deploys: [] });

            const ctx = createMockContext();
            await list.call(ctx as never, { limit: 20, page: 1 });

            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockListDeploys).toHaveBeenCalledOnce();
        });
    });

    describe("get", () => {
        it("should call getDeploy with the deploy ID and write JSON to stdout", async () => {
            const deploy = { id: 55, revision: "deadbeef" };
            mockGetDeploy.mockResolvedValueOnce(deploy);

            const ctx = createMockContext();
            await get.call(ctx as never, {}, 55);

            expect(mockGetDeploy).toHaveBeenCalledWith(55);
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(deploy, null, 2) + "\n",
            );
        });

        it("should create a new RollbarClient when token flag is provided", async () => {
            mockGetDeploy.mockResolvedValueOnce({ id: 1 });

            const ctx = createMockContext();
            await get.call(ctx as never, { token: "custom-tok" }, 1);

            expect(RollbarClient).toHaveBeenCalledWith({ projectToken: "custom-tok" });
            expect(mockGetDeploy).toHaveBeenCalledWith(1);
        });

        it("should use context rollbar client when no token flag is provided", async () => {
            mockGetDeploy.mockResolvedValueOnce({ id: 5 });

            const ctx = createMockContext();
            await get.call(ctx as never, {}, 5);

            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockGetDeploy).toHaveBeenCalledWith(5);
        });
    });
});
