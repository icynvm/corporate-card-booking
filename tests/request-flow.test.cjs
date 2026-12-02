const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const { createServer } = require("node:http");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const os = require("node:os");
const test = require("node:test");
const ts = require("typescript");
const { NextRequest, NextResponse } = require("next/server");

const root = path.resolve(__dirname, "..");
const account = { name: "Flow Test", email: "flow@example.test", password: "LocalTest123", department: "QA" };
const project = { id: "a1e402a2-835b-4664-98ac-43bb46548450", project_name: "Flow test project" };
const draft = {
    fullName: account.name, email: account.email, department: account.department, contactNo: "020000000",
    projectId: project.id, projectName: project.project_name, objective: "Campaign launch",
    amount: 1250, billingType: "ONE_TIME", bookingDate: "2026-12-02", effectiveDate: "2026-12-03",
    startDate: "2026-12-03", endDate: "2026-12-12", creditCardNo: "QA-1048",
    eventDetails: [{ eventId: "EV-001", accountCode: "AC-410" }],
    promotionalChannels: [{ channel: "Google", mediaAccountEmail: "ads@example.test", accessList: "QA" }],
};
const edit = {
    full_name: "Flow Test Edited", department: "Marketing", objective: "Updated campaign",
    project_id: "b84fd977-925e-4b2f-b132-3ae80a5cdfd2", project_name: "Updated project", amount: 1800,
    booking_date: "2026-12-04", effective_date: "2026-12-05",
    event_id: "EV-002", account_code: "AC-520", event_details: [{ eventId: "EV-002", accountCode: "AC-520" }],
};

function loadSource(relativePath, overrides = {}) {
    const file = path.join(root, relativePath);
    const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const mod = { exports: {} };
    const load = id => overrides[id] ?? (id.startsWith("@/") ? loadSource("src/" + id.slice(2) + ".ts", overrides) : require(id));
    new Function("exports", "module", "require", outputText)(mod.exports, mod, load);
    return mod.exports;
}

const routeRequest = (method, body) => new NextRequest("http://localhost/test", {
    method, headers: { cookie: "cc_session=unit-fixture", "content-type": "application/json" }, body: JSON.stringify(body),
});
const context = { params: { id: "request-1" } };
const unitSession = { pid: "owner-1", name: account.name, role: "user" };
const unitOptions = database => ({
    "@/lib/supabase": { createServerSupabase: () => database },
    "@/lib/session": { parseSessionToken: () => unitSession, getSessionCookieName: () => "cc_session" },
});

test("unit / signed sessions validate integrity, expiry and required configuration", async t => {
    const originalSecret = process.env.SESSION_SIGNING_SECRET;
    t.after(() => {
        if (originalSecret === undefined) delete process.env.SESSION_SIGNING_SECRET;
        else process.env.SESSION_SIGNING_SECRET = originalSecret;
    });
    process.env.SESSION_SIGNING_SECRET = randomUUID() + randomUUID();
    const { createSessionToken, parseSessionToken } = loadSource("src/lib/session.ts");
    const profile = { id: "owner-1", name: "ทดสอบ", email: account.email, role: "user", department: "QA" };
    const issued = await createSessionToken(profile);
    assert.deepEqual(await parseSessionToken(issued), {
        pid: profile.id, name: profile.name, email: profile.email, role: profile.role, department: profile.department,
    });
    assert.equal(await parseSessionToken("legacy-fixture"), null);
    const signingSecret = process.env.SESSION_SIGNING_SECRET;
    process.env.SESSION_SIGNING_SECRET = randomUUID() + randomUUID();
    assert.equal(await parseSessionToken(issued), null);
    process.env.SESSION_SIGNING_SECRET = signingSecret;
    const expires = Date.now() + 4 * 24 * 60 * 60 * 1000;
    t.mock.method(Date, "now", () => expires);
    assert.equal(await parseSessionToken(issued), null);
    delete process.env.SESSION_SIGNING_SECRET;
    await assert.rejects(() => createSessionToken(profile), /SESSION_SIGNING_SECRET/);
});

test("unit / registration rejects a short password", async () => {
    const { POST } = loadSource("src/app/api/auth/register/route.ts", unitOptions({}));
    const response = await POST(routeRequest("POST", { ...account, password: "12345" }));
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /at least 6 characters/);
});

test("unit / form validation keeps the event/account pair and rejects invalid fields", () => {
    const { requestFormSchema } = loadSource("src/lib/validations/schema.ts");
    assert.deepEqual(requestFormSchema.parse(draft).eventDetails, draft.eventDetails);
    const invalid = requestFormSchema.safeParse({ ...draft, amount: 0, creditCardNo: "", eventDetails: [] });
    assert.equal(invalid.success, false);
    assert.deepEqual(invalid.error.issues.map(issue => issue.path.join(".")), ["amount", "eventDetails", "creditCardNo"]);
});

test("unit / edit retains the changed event ID from the form payload", async () => {
    let record = { id: context.params.id, user_id: unitSession.pid, event_id: "EV-001", receipts: [] };
    const database = {
        from(table) {
            if (table === "audit_logs") return { insert: async () => ({ error: null }) };
            return {
                update: patch => ({ eq: async () => {
                    record = { ...record, ...JSON.parse(JSON.stringify(patch)) };
                    return { error: null };
                } }),
                select: () => ({ eq: () => ({ single: async () => ({ data: record }) }) }),
            };
        },
    };
    const { PUT, GET } = loadSource("src/app/api/requests/[id]/route.ts", unitOptions(database));
    assert.equal((await PUT(routeRequest("PUT", edit), context)).status, 200);
    const query = new NextRequest("http://localhost/test", { headers: { cookie: "cc_session=unit-fixture" } });
    const saved = await (await GET(query, context)).json();
    assert.equal(saved.event_id, "EV-002");
});

test("unit / cancellation rejects an already-cancelled request", async () => {
    const database = { from: () => ({ select: () => ({ eq: () => ({
        single: async () => ({ data: { id: context.params.id, user_id: unitSession.pid, status: "CANCELLED" } }),
    }) }) }) };
    const { PUT } = loadSource("src/app/api/requests/[id]/status/route.ts", unitOptions(database));
    const response = await PUT(routeRequest("PUT", { status: "CANCELLED" }), context);
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /cannot be modified/);
});

async function startFixture() {
    const tables = { profiles: [], otp_codes: [], projects: [project, { id: edit.project_id, project_name: edit.project_name }], requests: [], audit_logs: [], app_settings: [] };
    const server = createServer(async (req, res) => {
        const url = new URL(req.url, "http://127.0.0.1");
        const table = tables[url.pathname.split("/").at(-1)];
        const json = (code, value) => {
            res.writeHead(code, { "content-type": "application/json" });
            res.end(JSON.stringify(value));
        };
        if (url.pathname.startsWith("/storage/v1/")) return json(200, { Key: "local-test.pdf" });
        if (!table) return json(404, { message: "Unconfigured fixture table" });
        const matching = table.filter(row => [...url.searchParams].every(([column, filter]) => {
            if (filter.startsWith("eq.")) return String(row[column] ?? false) === filter.slice(3);
            if (filter.startsWith("gte.")) return String(row[column]) >= filter.slice(4);
            if (filter.startsWith("like.")) return String(row[column]).startsWith(filter.slice(5).replace(/[%*]$/, ""));
            return true;
        }));
        let rows = matching;
        if (req.method === "POST" || req.method === "PATCH") {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const body = JSON.parse(Buffer.concat(chunks).toString());
            if (req.method === "POST") {
                rows = [body].flat().map(row => ({ id: randomUUID(), created_at: new Date().toISOString(), used: false, ...row }));
                table.push(...rows);
            } else {
                rows.forEach(row => Object.assign(row, body));
            }
        }
        if (String(req.headers.accept).includes("application/vnd.pgrst.object+json")) {
            return rows.length ? json(200, rows[0]) : json(406, { code: "PGRST116", details: "The result contains 0 rows", message: "No rows" });
        }
        return json(200, rows);
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    return server;
}

async function freePort() {
    const listener = createServer().listen(0, "127.0.0.1");
    await once(listener, "listening");
    const { port } = listener.address();
    await new Promise(resolve => listener.close(resolve));
    return port;
}

async function startIsolatedApp(fixture, t) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "card-flow-test-"));
    for (const entry of ["src", "public", "package.json", "tsconfig.json", "postcss.config.mjs", "tailwind.config.ts", "next.config.mjs"]) {
        fs.cpSync(path.join(root, entry), path.join(directory, entry), { recursive: true });
    }
    const sessionCheck = path.join(directory, "src", "app", "session-check");
    fs.mkdirSync(sessionCheck);
    fs.writeFileSync(path.join(sessionCheck, "route.ts"), 'export function GET() { return new Response("Signed in"); }\n');
    fs.symlinkSync(path.join(root, "node_modules"), path.join(directory, "node_modules"), process.platform === "win32" ? "junction" : "dir");
    const port = await freePort();
    const env = {
        ...process.env, NODE_ENV: "development", NEXT_TELEMETRY_DISABLED: "1",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:" + fixture.address().port,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture-anon-key", SUPABASE_SERVICE_ROLE_KEY: "fixture-server-key",
        RESEND_API_KEY: "re_dummy_key_for_build", APPROVAL_SECRET: "isolated-flow-test-secret",
        SESSION_SIGNING_SECRET: randomUUID() + randomUUID(),
    };
    const app = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", String(port)], { cwd: directory, env, windowsHide: true });
    let logs = "";
    app.stdout.on("data", chunk => { logs += chunk; });
    app.stderr.on("data", chunk => { logs += chunk; });
    t.after(async () => {
        if (app.exitCode === null) {
            const exited = once(app, "exit");
            app.kill();
            await exited;
        }
        // Keep Next's temporary output available for diagnosing failures.
    });
    const deadline = Date.now() + 45000;
    while (!logs.includes("Ready in")) {
        assert.equal(app.exitCode, null, logs);
        assert.ok(Date.now() < deadline, logs || "Next.js did not become ready");
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    return { base: "http://127.0.0.1:" + port, logs: () => logs };
}

test("HTTP E2E / register, create, edit and cancel one request", { timeout: 220000 }, async t => {
    const fixture = await startFixture();
    t.after(() => { fixture.close(); fixture.closeAllConnections(); });
    const app = await startIsolatedApp(fixture, t);
    let cookie = "";
    let requestId;
    const call = async (method, route, body) => {
        const response = await fetch(app.base + route, {
            method, redirect: "manual", signal: AbortSignal.timeout(55000),
            headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        const raw = await response.text();
        assert.match(response.headers.get("content-type") || "", /application\/json/, app.logs().slice(-1800));
        return { response, payload: JSON.parse(raw) };
    };
    await t.test("register, verify OTP, then sign in", async () => {
        const registered = await call("POST", "/api/auth/register", account);
        assert.equal(registered.response.status, 200, JSON.stringify(registered.payload));
        assert.match(registered.payload.devCode, /^\d{6}$/);
        const verified = await call("POST", "/api/auth/verify-otp", { email: account.email, code: registered.payload.devCode });
        assert.equal(verified.response.status, 200, JSON.stringify(verified.payload));
        const otpSession = verified.response.headers.get("set-cookie");
        assert.match(otpSession, /^cc_session=.+HttpOnly/i);
        cookie = otpSession.split(";")[0];
        assert.equal((await call("GET", "/api/auth/me")).response.status, 200);
        const signedIn = await call("POST", "/api/auth/login", { email: account.email, password: account.password });
        assert.equal(signedIn.response.status, 200, JSON.stringify(signedIn.payload));
        const session = signedIn.response.headers.get("set-cookie");
        assert.match(session, /^cc_session=.+HttpOnly/i);
        cookie = session.split(";")[0];
        const current = await call("GET", "/api/auth/me");
        assert.equal(current.response.status, 200);
        assert.equal(current.payload.user.email, account.email);
        const protectedPage = await fetch(app.base + "/session-check", { redirect: "manual", headers: { cookie }, signal: AbortSignal.timeout(55000) });
        assert.equal(protectedPage.status, 200, app.logs().slice(-3500));
        const stale = await fetch(app.base + "/session-check", {
            redirect: "manual", headers: { cookie: "cc_session=legacy-fixture" }, signal: AbortSignal.timeout(55000),
        });
        assert.equal(stale.status, 307);
        assert.ok(stale.headers.get("location").endsWith("/login"));
    });
    await t.test("submit the form and read back the event, account and status", { skip: !cookie }, async () => {
        const created = await call("POST", "/api/requests", draft);
        assert.equal(created.response.status, 201, JSON.stringify(created.payload));
        requestId = created.payload.id;
        const detail = await call("GET", "/api/requests/" + requestId);
        assert.equal(detail.response.status, 200);
        assert.equal(detail.payload.status, "PENDING_APPROVAL");
        assert.equal(detail.payload.event_id, "EV-001");
        assert.equal(detail.payload.account_code, "AC-410");
    });
    await t.test("edit the request and read back all changed fields", { skip: !requestId }, async () => {
        const updated = await call("PUT", "/api/requests/" + requestId, edit);
        assert.equal(updated.response.status, 200, JSON.stringify(updated.payload));
        const detail = await call("GET", "/api/requests/" + requestId);
        assert.equal(detail.response.status, 200);
        const changes = Object.fromEntries(Object.keys(edit).map(key => [key, detail.payload[key]]));
        assert.deepEqual(changes, edit);
    });
    await t.test("cancel the request and confirm the updated status", { skip: !requestId }, async () => {
        const cancelled = await call("PUT", "/api/requests/" + requestId + "/status", { status: "CANCELLED" });
        assert.equal(cancelled.response.status, 200, JSON.stringify(cancelled.payload));
        const detail = await call("GET", "/api/requests/" + requestId);
        assert.equal(detail.response.status, 200);
        assert.equal(detail.payload.status, "CANCELLED");
    });
});
