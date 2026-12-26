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
