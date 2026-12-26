const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*", // 上线稳定后可改成你的 GitHub Pages 域名
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === "/") {
      return Response.json(
        { ok: true, endpoint: "/api/data" },
        { headers: CORS_HEADERS }
      );
    }

    if (url.pathname !== "/api/data") {
      return new Response("Not found", { status: 404, headers: CORS_HEADERS });
    }

    if (request.method === "GET") {
      if (!env.SITE_KV) {
        return Response.json(
          { error: "Missing SITE_KV binding" },
          { status: 500, headers: CORS_HEADERS }
        );
      }
      const raw = await env.SITE_KV.get("site_data");
      let data = { prices: [], members: [] };
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = { prices: [], members: [] };
        }
      }
      return Response.json(data, { headers: CORS_HEADERS });
    }

    if (request.method === "PUT") {
      const auth = request.headers.get("Authorization") || "";
      const token = auth.replace(/^Bearer\s+/i, "").trim();
      if (!env.ADMIN_TOKEN || token !== env.ADMIN_TOKEN) {
        return Response.json(
          { error: "Unauthorized" },
          { status: 401, headers: CORS_HEADERS }
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json(
          { error: "Invalid JSON" },
          { status: 400, headers: CORS_HEADERS }
        );
      }

      if (!Array.isArray(body?.prices) || !Array.isArray(body?.members)) {
        return Response.json(
          { error: "Invalid payload" },
          { status: 400, headers: CORS_HEADERS }
        );
      }

      await env.SITE_KV.put(
        "site_data",
        JSON.stringify({
          prices: body.prices,
          members: body.members,
        })
      );
      return Response.json({ ok: true }, { headers: CORS_HEADERS });
    }

    return new Response("Method not allowed", { status: 405, headers: CORS_HEADERS });
  },
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === "/api/contact" && request.method === "POST") {
      try {
        const body = await request.json();
        const message = String(body?.message || "").trim();
        const page = String(body?.page || "").trim();
        if (!message || message.length > 1000) {
          return Response.json({ error: "Invalid message" }, { status: 400, headers: corsHeaders });
        }

        const webhookRes = await fetch(env.DISCORD_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: "SHIYUE 网页报单",
            embeds: [{
              title: "新的网页咨询 / 报单",
              description: message,
              color: 0x8b7bff,
              fields: page ? [{ name: "来源页面", value: page, inline: false }] : [],
              timestamp: new Date().toISOString(),
            }],
          }),
        });

        if (!webhookRes.ok) {
          return Response.json({ error: "Discord forward failed" }, { status: 502, headers: corsHeaders });
        }
        return Response.json({ ok: true }, { headers: corsHeaders });
      } catch {
        return Response.json({ error: "Bad request" }, { status: 400, headers: corsHeaders });
      }
    }

    // 原有 /api/data 路由保持不变...
  },
};
