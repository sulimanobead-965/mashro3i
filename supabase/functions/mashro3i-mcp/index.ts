/**
 * Mashro3i connector for Claude (remote MCP server, Supabase Edge Function).
 *
 * - POST /functions/v1/mashro3i-mcp/link          { email, password } -> { url }
 * - POST /functions/v1/mashro3i-mcp/mcp/<token>   MCP Streamable HTTP (JSON, stateless)
 *
 * The token is the user's sign-in, encrypted (AES-GCM) with a key derived from the
 * project's service role key. Only this function can read it. Each request signs in
 * as that user, so row-level security keeps every user to their own data.
 * Changing the password revokes the link. Deploy with verify_jwt = false.
 */

interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  ENC_KEY: string;
  ALLOWED_ORIGINS?: string;
}

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "mashro3i", title: "مشروعي", version: "1.0.0" };

const DEFAULT_CATEGORIES = [
  "راتب الحارس", "حديد", "رمل", "خرسانة", "طابوق", "التهوية والغاز", "كهرباء", "صحي",
  "مقاول", "تكييف", "أبواب ونوافذ", "أصباغ", "سيراميك ورخام", "جبس", "عمالة", "أخرى",
];

// ---------- crypto ----------
const enc = new TextEncoder();
const dec = new TextDecoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
async function aesKey(secret: string): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function sealToken(secret: string, data: { e: string; p: string }): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secret), enc.encode(JSON.stringify(data))),
  );
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv);
  out.set(ct, iv.length);
  return b64url(out);
}
async function openToken(secret: string, token: string): Promise<{ e: string; p: string } | null> {
  try {
    const raw = fromB64url(token);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, await aesKey(secret), raw.slice(12));
    return JSON.parse(dec.decode(pt));
  } catch {
    return null;
  }
}

// ---------- supabase ----------
interface Session { access: string; userId: string; exp: number }
const sessions = new Map<string, Session>();

class UserError extends Error {}

async function signIn(env: Env, email: string, password: string): Promise<Session> {
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: env.SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!r.ok) throw new UserError("تعذّر تسجيل الدخول. ربما تغيّرت كلمة المرور؛ أنشئ رابطاً جديداً من إعدادات مشروعي.");
  const j: any = await r.json();
  return { access: j.access_token, userId: j.user.id, exp: Date.now() + (j.expires_in - 120) * 1000 };
}

async function sessionFor(env: Env, token: string): Promise<Session> {
  const hit = sessions.get(token);
  if (hit && hit.exp > Date.now()) return hit;
  const creds = await openToken(env.ENC_KEY, token);
  if (!creds) throw new UserError("رابط غير صالح");
  const s = await signIn(env, creds.e, creds.p);
  sessions.set(token, s);
  return s;
}

async function db(env: Env, s: Session, path: string, init: RequestInit = {}): Promise<any> {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${s.access}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers || {}),
    },
  });
  const text = await r.text();
  if (!r.ok) throw new UserError(`خطأ من قاعدة البيانات (${r.status}): ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

// ---------- helpers ----------
const round = (n: number) => Math.round(n * 1000) / 1000;
const kwd = (n: number) => `${round(n).toLocaleString("en-US", { maximumFractionDigits: 3 })} د.ك`;
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); // Kuwait time
const enc1 = encodeURIComponent;

function statusFromAmounts(amount: number, paid: number, current?: string) {
  if (amount > 0 && paid >= amount) return "paid";
  if (current === "overdue") return "overdue";
  if (paid > 0) return "pending";
  return "unpaid";
}
function shownStatus(o: any) {
  const paid = Number(o.paid_amount) || 0;
  if (o.amount > 0 && paid >= o.amount) return "paid";
  if (o.status === "overdue") return "overdue";
  if (o.status === "paid") return "paid";
  if (paid > 0) return "pending";
  return "unpaid";
}
const STATUS_AR: Record<string, string> = { unpaid: "غير مدفوع", pending: "مدفوع جزئياً", paid: "مدفوع", overdue: "متأخر" };

function need(v: unknown, name: string) {
  if (v === undefined || v === null || v === "") throw new UserError(`الحقل ${name} مطلوب`);
}
function num(v: unknown, name: string): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new UserError(`${name} يجب أن يكون رقماً موجباً`);
  return n;
}
function dateStr(v: unknown, name: string): string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new UserError(`${name} بصيغة YYYY-MM-DD`);
  return v;
}

// ---------- tools ----------
const S = (props: Record<string, any>, required: string[] = []) => ({ type: "object", properties: props, required });
const str = (description: string) => ({ type: "string", description });
const number = (description: string) => ({ type: "number", description });

const TOOLS = [
  {
    name: "get_summary",
    title: "ملخص المشروع",
    description: "ملخص مشروع البناء: إجمالي التكاليف حسب الفئة، وإجمالي الالتزامات والمدفوع والمتبقي. المبالغ بالدينار الكويتي.",
    inputSchema: S({}),
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_categories",
    title: "الفئات",
    description: "فئات التكاليف المستخدمة في المشروع والفئات الافتراضية. استخدم إحداها عند الإضافة.",
    inputSchema: S({}),
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_costs",
    title: "عرض التكاليف",
    description: "يعرض بنود تكاليف البناء مع الفلترة بالفئة أو التاريخ أو البحث بالاسم.",
    inputSchema: S({
      category: str("اسم الفئة"),
      from: str("من تاريخ YYYY-MM-DD"),
      to: str("إلى تاريخ YYYY-MM-DD"),
      search: str("بحث في اسم البند"),
      limit: number("أقصى عدد (افتراضي 100)"),
    }),
    annotations: { readOnlyHint: true },
  },
  {
    name: "add_cost",
    title: "إضافة تكلفة",
    description: "يضيف بند تكلفة (فاتورة) للمشروع. القيمة بالدينار الكويتي.",
    inputSchema: S(
      { name: str("وصف البند"), value: number("المبلغ د.ك"), category: str("الفئة"), date: str("التاريخ YYYY-MM-DD (افتراضي اليوم)") },
      ["name", "value", "category"],
    ),
  },
  {
    name: "update_cost",
    title: "تعديل تكلفة",
    description: "يعدّل بند تكلفة موجود بالمعرّف id (من list_costs).",
    inputSchema: S(
      { id: str("معرّف البند"), name: str("الوصف"), value: number("المبلغ"), category: str("الفئة"), date: str("YYYY-MM-DD") },
      ["id"],
    ),
    annotations: { idempotentHint: true },
  },
  {
    name: "delete_cost",
    title: "حذف تكلفة",
    description: "يحذف بند تكلفة نهائياً بالمعرّف id. تأكد من المستخدم قبل الحذف.",
    inputSchema: S({ id: str("معرّف البند") }, ["id"]),
    annotations: { destructiveHint: true },
  },
  {
    name: "list_obligations",
    title: "عرض الالتزامات",
    description: "يعرض الالتزامات المالية (دفعات المقاولين والموردين) مع المدفوع والمتبقي والحالة.",
    inputSchema: S({
      status: { type: "string", enum: ["unpaid", "pending", "paid", "overdue"], description: "الحالة" },
      category: str("الفئة"),
      search: str("بحث في الوصف"),
    }),
    annotations: { readOnlyHint: true },
  },
  {
    name: "add_obligation",
    title: "إضافة التزام",
    description: "يضيف التزاماً مالياً جديداً.",
    inputSchema: S(
      {
        description: str("وصف الالتزام"),
        amount: number("المبلغ الكلي د.ك"),
        category: str("الفئة"),
        due_date: str("تاريخ الاستحقاق YYYY-MM-DD"),
        paid_amount: number("المدفوع حتى الآن (افتراضي 0)"),
      },
      ["description", "amount", "category"],
    ),
  },
  {
    name: "update_obligation",
    title: "تعديل التزام",
    description: "يعدّل التزاماً بالمعرّف id. يمكن تعليمه متأخراً بـ overdue=true.",
    inputSchema: S(
      {
        id: str("معرّف الالتزام"),
        description: str("الوصف"),
        amount: number("المبلغ الكلي"),
        category: str("الفئة"),
        due_date: str("YYYY-MM-DD"),
        paid_amount: number("المدفوع"),
        overdue: { type: "boolean", description: "تعليمه متأخراً أو إلغاء ذلك" },
      },
      ["id"],
    ),
    annotations: { idempotentHint: true },
  },
  {
    name: "add_payment",
    title: "تسجيل دفعة",
    description: "يسجّل دفعة على التزام فيزيد المدفوع ويحدّث الحالة.",
    inputSchema: S({ id: str("معرّف الالتزام"), amount: number("مبلغ الدفعة د.ك") }, ["id", "amount"]),
  },
  {
    name: "delete_obligation",
    title: "حذف التزام",
    description: "يحذف التزاماً نهائياً بالمعرّف id. تأكد من المستخدم قبل الحذف.",
    inputSchema: S({ id: str("معرّف الالتزام") }, ["id"]),
    annotations: { destructiveHint: true },
  },
];

const costOut = (c: any) => ({ id: c.id, name: c.name, value: Number(c.value), category: c.category, date: c.date });
const oblOut = (o: any) => {
  const paid = Number(o.paid_amount) || 0;
  const st = shownStatus(o);
  return {
    id: o.id, description: o.description, category: o.category, amount: Number(o.amount), paid_amount: paid,
    remaining: round(Math.max(0, o.amount - paid)), due_date: o.due_date, status: st, status_ar: STATUS_AR[st],
  };
};

async function callTool(env: Env, s: Session, name: string, a: any): Promise<any> {
  switch (name) {
    case "get_summary": {
      const [costs, obls] = await Promise.all([
        db(env, s, "construction_costs?select=value,category,date"),
        db(env, s, "budget_obligations?select=amount,paid_amount,status,due_date"),
      ]);
      const byCat: Record<string, number> = {};
      let total = 0;
      for (const c of costs) { total += Number(c.value); byCat[c.category] = (byCat[c.category] || 0) + Number(c.value); }
      let oTotal = 0, oPaid = 0;
      const byStatus: Record<string, number> = { unpaid: 0, pending: 0, paid: 0, overdue: 0 };
      for (const o of obls) { oTotal += Number(o.amount); oPaid += Number(o.paid_amount) || 0; byStatus[shownStatus(o)]++; }
      return {
        currency: "KWD",
        costs: {
          total: round(total), total_text: kwd(total), count: costs.length,
          by_category: Object.entries(byCat).sort((x, y) => y[1] - x[1]).map(([category, v]) => ({ category, total: round(v) })),
        },
        obligations: {
          total: round(oTotal), paid: round(oPaid), remaining: round(oTotal - oPaid), count: obls.length, by_status: byStatus,
        },
      };
    }
    case "list_categories": {
      const [c, o] = await Promise.all([
        db(env, s, "construction_costs?select=category"),
        db(env, s, "budget_obligations?select=category"),
      ]);
      const used = new Set<string>([...c, ...o].map((x: any) => x.category));
      return { used: [...used], defaults: DEFAULT_CATEGORIES };
    }
    case "list_costs": {
      let q = "construction_costs?select=id,name,value,category,date&order=date.desc,created_at.desc";
      if (a.category) q += `&category=eq.${enc1(a.category)}`;
      if (a.from) q += `&date=gte.${dateStr(a.from, "from")}`;
      if (a.to) q += `&date=lte.${dateStr(a.to, "to")}`;
      if (a.search) q += `&name=ilike.*${enc1(String(a.search).replace(/[*,()]/g, " "))}*`;
      q += `&limit=${Math.min(Math.max(Number(a.limit) || 100, 1), 500)}`;
      const rows = (await db(env, s, q)).map(costOut);
      const total = rows.reduce((t: number, r: any) => t + r.value, 0);
      return { count: rows.length, total: round(total), items: rows };
    }
    case "add_cost": {
      need(a.name, "name"); need(a.category, "category");
      const row = { name: String(a.name), value: num(a.value, "value"), category: String(a.category), date: a.date ? dateStr(a.date, "date") : today(), user_id: s.userId };
      const [r] = await db(env, s, "construction_costs", { method: "POST", body: JSON.stringify(row) });
      return { added: costOut(r) };
    }
    case "update_cost": {
      need(a.id, "id");
      const patch: any = {};
      if (a.name !== undefined) patch.name = String(a.name);
      if (a.value !== undefined) patch.value = num(a.value, "value");
      if (a.category !== undefined) patch.category = String(a.category);
      if (a.date !== undefined) patch.date = dateStr(a.date, "date");
      if (!Object.keys(patch).length) throw new UserError("لا يوجد ما يُعدَّل");
      const r = await db(env, s, `construction_costs?id=eq.${enc1(a.id)}`, { method: "PATCH", body: JSON.stringify(patch) });
      if (!r.length) throw new UserError("لم يُعثر على البند");
      return { updated: costOut(r[0]) };
    }
    case "delete_cost": {
      need(a.id, "id");
      const r = await db(env, s, `construction_costs?id=eq.${enc1(a.id)}`, { method: "DELETE" });
      if (!r.length) throw new UserError("لم يُعثر على البند");
      return { deleted: costOut(r[0]) };
    }
    case "list_obligations": {
      let q = "budget_obligations?select=*&order=due_date.asc.nullslast,created_at.desc";
      if (a.category) q += `&category=eq.${enc1(a.category)}`;
      if (a.search) q += `&description=ilike.*${enc1(String(a.search).replace(/[*,()]/g, " "))}*`;
      let rows = (await db(env, s, q)).map(oblOut);
      if (a.status) rows = rows.filter((r: any) => r.status === a.status);
      const t = rows.reduce((x: any, r: any) => ({ amount: x.amount + r.amount, paid: x.paid + r.paid_amount }), { amount: 0, paid: 0 });
      return { count: rows.length, total: round(t.amount), paid: round(t.paid), remaining: round(t.amount - t.paid), items: rows };
    }
    case "add_obligation": {
      need(a.description, "description"); need(a.category, "category");
      const amount = num(a.amount, "amount");
      const paid = a.paid_amount !== undefined ? num(a.paid_amount, "paid_amount") : 0;
      const row = {
        description: String(a.description), amount, paid_amount: paid, category: String(a.category),
        due_date: a.due_date ? dateStr(a.due_date, "due_date") : null, status: statusFromAmounts(amount, paid), user_id: s.userId,
      };
      const [r] = await db(env, s, "budget_obligations", { method: "POST", body: JSON.stringify(row) });
      return { added: oblOut(r) };
    }
    case "update_obligation":
    case "add_payment": {
      need(a.id, "id");
      const [cur] = await db(env, s, `budget_obligations?id=eq.${enc1(a.id)}&select=*`);
      if (!cur) throw new UserError("لم يُعثر على الالتزام");
      const patch: any = {};
      let amount = Number(cur.amount), paid = Number(cur.paid_amount) || 0, status = cur.status;
      if (name === "add_payment") {
        const pay = num(a.amount, "amount");
        if (pay <= 0) throw new UserError("مبلغ الدفعة يجب أن يكون أكبر من صفر");
        paid = round(paid + pay);
        patch.paid_amount = paid;
      } else {
        if (a.description !== undefined) patch.description = String(a.description);
        if (a.category !== undefined) patch.category = String(a.category);
        if (a.due_date !== undefined) patch.due_date = a.due_date ? dateStr(a.due_date, "due_date") : null;
        if (a.amount !== undefined) amount = patch.amount = num(a.amount, "amount");
        if (a.paid_amount !== undefined) paid = patch.paid_amount = num(a.paid_amount, "paid_amount");
        if (a.overdue === true) status = "overdue";
        if (a.overdue === false && status === "overdue") status = "unpaid";
      }
      patch.status = statusFromAmounts(amount, paid, status);
      const r = await db(env, s, `budget_obligations?id=eq.${enc1(a.id)}`, { method: "PATCH", body: JSON.stringify(patch) });
      return { updated: oblOut(r[0]) };
    }
    case "delete_obligation": {
      need(a.id, "id");
      const r = await db(env, s, `budget_obligations?id=eq.${enc1(a.id)}`, { method: "DELETE" });
      if (!r.length) throw new UserError("لم يُعثر على الالتزام");
      return { deleted: oblOut(r[0]) };
    }
  }
  throw new UserError(`أداة غير معروفة: ${name}`);
}

// ---------- MCP ----------
const INSTRUCTIONS =
  "هذا موصّل تطبيق «مشروعي» لمتابعة تكاليف بناء بيت في الكويت. المبالغ بالدينار الكويتي (د.ك). " +
  "استخدم get_summary لنظرة عامة، وlist_categories قبل الإضافة لاختيار فئة موجودة. " +
  "اعرض المعرّفات (id) للمستخدم فقط عند الحاجة، وتأكد منه قبل أي حذف.";

async function handleRpc(env: Env, token: string, msg: any): Promise<any | null> {
  const { id, method, params } = msg || {};
  const reply = (result: any) => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
  if (id === undefined || id === null) return null; // notification
  switch (method) {
    case "initialize": {
      const v = PROTOCOL_VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : PROTOCOL_VERSIONS[0];
      await sessionFor(env, token);
      return reply({ protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS });
    }
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      try {
        const s = await sessionFor(env, token);
        const data = await callTool(env, s, params?.name, params?.arguments || {});
        return reply({ content: [{ type: "text", text: JSON.stringify(data, null, 1) }], structuredContent: data });
      } catch (e: any) {
        if (e instanceof UserError) return reply({ content: [{ type: "text", text: e.message }], isError: true });
        return reply({ content: [{ type: "text", text: "حدث خطأ غير متوقع" }], isError: true });
      }
    }
    case "resources/list":
      return reply({ resources: [] });
    case "prompts/list":
      return reply({ prompts: [] });
    default:
      return fail(-32601, `Method not found: ${method}`);
  }
}

// ---------- HTTP ----------
function cors(env: Env, req: Request): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": req.headers.get("Origin") || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    Vary: "Origin",
  };
}
const json = (data: any, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...headers } });

const ENV_PROMISE = (async (): Promise<Env> => {
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const digest = await crypto.subtle.digest("SHA-256", enc.encode("mashro3i-mcp-link:" + service));
  return {
    SUPABASE_URL: Deno.env.get("SUPABASE_URL") ?? "",
    SUPABASE_ANON_KEY: Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "",
    ENC_KEY: b64url(new Uint8Array(digest)),
  };
})();

Deno.serve(async (req: Request): Promise<Response> => {
  const env = await ENV_PROMISE;
  {
    const url = new URL(req.url);
    const all = url.pathname.split("/").filter(Boolean);
    const at = all.indexOf("mashro3i-mcp");
    const parts = at >= 0 ? all.slice(at + 1) : all;
    const publicBase = `${env.SUPABASE_URL}/functions/v1/mashro3i-mcp`;

    if (parts.length === 0 || parts[0] === "health") return json({ ok: true, name: SERVER_INFO.name });

    if (parts[0] === "link") {
      const h = cors(env, req);
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
      if (req.method !== "POST") return json({ error: "method" }, 405, h);
      const body: any = await req.json().catch(() => ({}));
      if (!body.email || !body.password) return json({ error: "البريد وكلمة المرور مطلوبة" }, 400, h);
      try {
        await signIn(env, String(body.email), String(body.password));
      } catch {
        return json({ error: "كلمة المرور غير صحيحة" }, 401, h);
      }
      const token = await sealToken(env.ENC_KEY, { e: String(body.email), p: String(body.password) });
      return json({ url: `${publicBase}/mcp/${token}` }, 200, h);
    }

    if (parts[0] === "mcp" && parts[1]) {
      const token = parts[1];
      if (req.method === "GET") return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
      if (req.method === "DELETE") return new Response(null, { status: 204 });
      if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
      if (!(await openToken(env.ENC_KEY, token))) return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "رابط غير صالح" } }, 404);
      let body: any;
      try { body = await req.json(); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400); }
      try {
        if (Array.isArray(body)) {
          const out = (await Promise.all(body.map((m) => handleRpc(env, token, m)))).filter(Boolean);
          return out.length ? json(out) : new Response(null, { status: 202 });
        }
        const out = await handleRpc(env, token, body);
        return out ? json(out) : new Response(null, { status: 202 });
      } catch (e: any) {
        const message = e instanceof UserError ? e.message : "Internal error";
        return json({ jsonrpc: "2.0", id: body?.id ?? null, error: { code: -32000, message } }, 200);
      }
    }

    return json({ error: "not found" }, 404);
  }
});
