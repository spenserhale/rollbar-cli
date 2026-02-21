import { buildCommand, buildRouteMap } from "@stricli/core";

export const listCommand = buildCommand({
    loader: async () => {
        const { list } = await import("./impl");
        return list;
    },
    parameters: {
        positional: {
            kind: "tuple",
            parameters: [],
        },
        flags: {
            token: {
                kind: "parsed",
                parse: String,
                brief: "Account access token override",
                optional: true,
            },
        },
    },
    docs: {
        brief: "List all projects",
    },
});

export const getCommand = buildCommand({
    loader: async () => {
        const { get } = await import("./impl");
        return get;
    },
    parameters: {
        positional: {
            kind: "tuple",
            parameters: [
                {
                    brief: "Project ID",
                    parse: Number,
                },
            ],
        },
        flags: {
            token: {
                kind: "parsed",
                parse: String,
                brief: "Account access token override",
                optional: true,
            },
        },
    },
    docs: {
        brief: "Get a project by ID",
    },
});

export const projectsRoutes = buildRouteMap({
    routes: {
        list: listCommand,
        get: getCommand,
    },
    docs: {
        brief: "Manage Rollbar projects",
    },
});
