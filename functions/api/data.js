// FamilyFi shared storage (Cloudflare Pages Function)
// Put this file in your repo at: functions/api/data.js
// It needs a KV namespace bound as FAMILYFI (see DEPLOY.md, step 4).
// Cloudflare Access protects this endpoint along with the rest of the site.

const JSON_HEADERS = { "content-type": "application/json", "cache-control": "no-store" };

export async function onRequestGet({ env }) {
  const saved = await env.FAMILYFI.get("state");
  return new Response(saved || "{}", { headers: JSON_HEADERS });
}

export async function onRequestPut({ request, env }) {
  const body = await request.text();
  if (body.length > 200000) {
    return new Response(JSON.stringify({ error: "Too large" }), { status: 413, headers: JSON_HEADERS });
  }
  try {
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed.state !== "object") throw new Error("Missing state");
  } catch (e) {
    return new Response(JSON.stringify({ error: "Not valid FamilyFi data" }), { status: 400, headers: JSON_HEADERS });
  }
  // Keep the previous version as a one-step undo
  const previous = await env.FAMILYFI.get("state");
  if (previous) await env.FAMILYFI.put("state-previous", previous);
  await env.FAMILYFI.put("state", body);
  return new Response(JSON.stringify({ ok: true }), { headers: JSON_HEADERS });
}
