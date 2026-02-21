import type { CommandContext } from "@stricli/core";
import type { StricliAutoCompleteContext } from "@stricli/auto-complete";
import { RollbarClient } from "./lib/rollbar-client.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface LocalContext extends CommandContext, StricliAutoCompleteContext {
    readonly process: NodeJS.Process;
    readonly rollbar: RollbarClient;
    // ...
}

export function buildContext(process: NodeJS.Process): LocalContext {
    const rollbar = new RollbarClient();
    return {
        process,
        os,
        fs,
        path,
        rollbar,
    };
}
