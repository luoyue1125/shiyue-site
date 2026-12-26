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
