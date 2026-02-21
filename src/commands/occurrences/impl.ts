import type { LocalContext } from "../../context";
import { RollbarClient } from "../../lib/rollbar-client.js";

interface ListFlags {
    itemId?: number;
    limit: number;
    page: number;
    token?: string;
}

export async function list(this: LocalContext, flags: ListFlags): Promise<void> {
    const client = flags.token ? new RollbarClient({ projectToken: flags.token }) : this.rollbar;
    const result = await client.listOccurrences({
        itemId: flags.itemId,
        limit: flags.limit,
        page: flags.page,
    });
    this.process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

interface GetFlags {
    token?: string;
}

export async function get(this: LocalContext, flags: GetFlags, id: string): Promise<void> {
    const client = flags.token ? new RollbarClient({ projectToken: flags.token }) : this.rollbar;
    const result = await client.getOccurrence(id);
    this.process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
