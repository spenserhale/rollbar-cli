import { describe, it, expect, vi, beforeEach } from "vitest";

const mockListProjects = vi.fn();
const mockGetProject = vi.fn();

vi.mock("../../src/lib/rollbar-client.js", () => ({
    RollbarClient: vi.fn().mockImplementation(function () {
        return {
            listProjects: mockListProjects,
            getProject: mockGetProject,
        };
    }),
}));

import { RollbarClient } from "../../src/lib/rollbar-client.js";
import { list, get } from "../../src/commands/projects/impl.js";

function createMockContext(rollbarOverrides: Record<string, unknown> = {}) {
    return {
        process: {
            stdout: { write: vi.fn() },
            stderr: { write: vi.fn() },
        },
        rollbar: {
            listProjects: mockListProjects,
            getProject: mockGetProject,
            ...rollbarOverrides,
        },
    };
}

describe("projects commands", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // -------------------------------------------------------------------
    // list
    // -------------------------------------------------------------------
    describe("list", () => {
        it("should call listProjects and write JSON to stdout", async () => {
            const projects = [{ id: 1, name: "proj-a" }, { id: 2, name: "proj-b" }];
            mockListProjects.mockResolvedValueOnce(projects);

            const ctx = createMockContext();
            await list.call(ctx as never, {});

            expect(mockListProjects).toHaveBeenCalledOnce();
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(projects, null, 2) + "\n",
            );
        });

        it("should create a new RollbarClient when token flag is provided", async () => {
            mockListProjects.mockResolvedValueOnce([]);

            const ctx = createMockContext();
            await list.call(ctx as never, { token: "custom-token" });

            expect(RollbarClient).toHaveBeenCalledWith({ accountToken: "custom-token" });
            expect(mockListProjects).toHaveBeenCalledOnce();
        });

        it("should use context rollbar client when no token flag is provided", async () => {
            mockListProjects.mockResolvedValueOnce([]);

            const ctx = createMockContext();
            await list.call(ctx as never, {});

            // RollbarClient constructor should not have been called for this invocation
            // (only the mock setup call exists)
            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockListProjects).toHaveBeenCalledOnce();
        });
    });

    // -------------------------------------------------------------------
    // get
    // -------------------------------------------------------------------
    describe("get", () => {
        it("should call getProject with the given id and write JSON to stdout", async () => {
            const project = { id: 42, name: "my-project" };
            mockGetProject.mockResolvedValueOnce(project);

            const ctx = createMockContext();
            await get.call(ctx as never, {}, 42);

            expect(mockGetProject).toHaveBeenCalledWith(42);
            expect(ctx.process.stdout.write).toHaveBeenCalledWith(
                JSON.stringify(project, null, 2) + "\n",
            );
        });

        it("should create a new RollbarClient when token flag is provided", async () => {
            mockGetProject.mockResolvedValueOnce({ id: 10 });

            const ctx = createMockContext();
            await get.call(ctx as never, { token: "override-token" }, 10);

            expect(RollbarClient).toHaveBeenCalledWith({ accountToken: "override-token" });
            expect(mockGetProject).toHaveBeenCalledWith(10);
        });

        it("should use context rollbar client when no token flag is provided", async () => {
            mockGetProject.mockResolvedValueOnce({ id: 5 });

            const ctx = createMockContext();
            await get.call(ctx as never, {}, 5);

            expect(RollbarClient).not.toHaveBeenCalled();
            expect(mockGetProject).toHaveBeenCalledWith(5);
        });
    });
});
