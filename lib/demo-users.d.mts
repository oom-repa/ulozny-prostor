import type { ClientBase } from "pg";

export declare const DEMO_DOMAIN: string;
export declare const DEMO_USERS: { email: string; name: string }[];
export declare function hashPassword(password: string): Promise<string>;
export declare function verifyPassword(hash: string | null | undefined, password: string): Promise<boolean>;
export declare function ensureDemoUsers(
  client: Pick<ClientBase, "query">,
  password: string | undefined,
  users?: { email: string; name: string }[],
): Promise<string[]>;
