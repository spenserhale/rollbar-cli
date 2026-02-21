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
            itemId: {
                kind: "parsed",
                parse: Number,
                brief: "Filter by item ID",
                optional: true,
            },
            limit: {
                kind: "parsed",
                parse: Number,
                brief: "Maximum number of occurrences to return",
                default: "20",
            },
            page: {
                kind: "parsed",
                parse: Number,
                brief: "Page number for pagination",
                default: "1",
            },
            token: {
                kind: "parsed",
                parse: String,
                brief: "Project access token override",
                optional: true,
            },
        },
    },
    docs: {
        brief: "List occurrences of errors",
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
                    brief: "Occurrence ID",
                    parse: String,
                },
            ],
        },
        flags: {
            token: {
                kind: "parsed",
                parse: String,
                brief: "Project access token override",
                optional: true,
            },
        },
    },
    docs: {
        brief: "Get a specific occurrence",
    },
});

export const occurrencesRoutes = buildRouteMap({
    routes: {
        list: listCommand,
        get: getCommand,
    },
    docs: {
        brief: "Manage Rollbar occurrences",
    },
});
