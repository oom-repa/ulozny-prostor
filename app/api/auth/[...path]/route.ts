import { isEmailAllowed } from "@/lib/allowed-emails";
import { auth } from "@/lib/auth";
import { resolveDemoLogin } from "@/lib/demo-account";
import { ensureDemoUsers } from "@/lib/demo-users.mjs";
import { pool } from "@/lib/db";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  // Registrace jen pro e-maily z env ALLOWED_EMAILS; přihlášení existujících účtů beze změny.
  const { path } = await context.params;
  if (path.join("/").endsWith("sign-up/email")) {
    const body = await request.clone().json().catch(() => ({}));
    if (!isEmailAllowed(String(body.email ?? ""), process.env.ALLOWED_EMAILS)) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }
  // Přihlášení demo jménem („vlastnik.vera“…, skryté aliasy „demo1“… / „demo“) přeložíme na demo účet; jeho heslo je jen v env DEMO_PASSWORD.
  if (path.join("/").endsWith("sign-in/email")) {
    const body = await request.clone().json().catch(() => ({}));
    const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DEMO_PASSWORD);
    if (login.email !== body.email) {
      const demoRequest = () => {
        const headers = new Headers(request.headers);
        headers.delete("content-length");
        return new Request(request.url, { method: "POST", headers, body: JSON.stringify({ ...body, ...login }) });
      };
      const response = await auth().handler().POST(demoRequest(), context);
      if (response.ok) return response;
      // Pojistka: demo účty chybí (nebo mají jiné heslo) → založit je a zkusit znovu.
      if (await provisionDemoUsers()) return auth().handler().POST(demoRequest(), context);
      return response;
    }
  }
  return auth().handler().POST(request, context);
}

/** Založí demo účty v neon_auth; true, pokud něco změnil. */
async function provisionDemoUsers() {
  const client = await pool().connect();
  try {
    return (await ensureDemoUsers(client, process.env.DEMO_PASSWORD)).length > 0;
  } catch (error) {
    console.error("demo účty: založení selhalo", error);
    return false;
  } finally {
    client.release();
  }
}
