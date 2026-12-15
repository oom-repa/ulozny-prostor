import type { ClientBase } from "pg";

export declare const SEED_SQL: string;
export declare const DEMO_PHOTO_KEYS_SQL: string;
export declare const WIPE_DEMO_SQL: string;
export declare function resetDemoData(client: Pick<ClientBase, "query">, password: string | undefined): Promise<string[]>;
