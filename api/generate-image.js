export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = req.body && Object.keys(req.body).length ? req.body : await parseRequestBody(req);

    const payload = {
      model: body.model || "img3",
      prompt: body.prompt || "",
      n: typeof body.n === "number" ? body.n : 1,
      size: body.size || "1024x1024",
      ...(body.extra || {})
    };

    if (!payload.prompt || payload.prompt.trim() === "") {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const INFIP_API_KEY = process.env.INFIP_API_KEY;
    if (!INFIP_API_KEY) return res.status(500).json({ error: "Missing INFIP_API_KEY" });

    const infipResp = await fetch("https://api.infip.pro/v1/images/generations", {
      method: "POST",
      headers: { "Authorization": `Bearer ${INFIP_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await infipResp.json();
    return res.status(infipResp.status).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}

async function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); } 
      catch { resolve({}); }
    });
    req.on("error", (err) => reject(err));
  });
}
