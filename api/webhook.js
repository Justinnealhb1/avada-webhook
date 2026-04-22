// api/webhook.js — Deploy this to Vercel (free tier works great)
// 1. Create a new project at vercel.com
// 2. Paste this file at /api/webhook.js
// 3. Add environment variable: STORAGE_SECRET=any-random-string-you-choose
// 4. Deploy — your webhook URL will be: https://your-app.vercel.app/api/webhook
// 5. Paste that URL into Avada Forms > Form Settings > Form Action URL

import { kv } from "@vercel/kv"; // Free Vercel KV storage

const SECRET = process.env.STORAGE_SECRET;

export default async function handler(req, res) {
  // CORS — allow your Claude app to read data
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();

  // POST — receive a new form submission from Avada
  if (req.method === "POST") {
    try {
      const body = req.body;
      const entry = {
        id: `sub_${Date.now()}`,
        receivedAt: new Date().toISOString(),
        fields: body, // Store all fields dynamically — no hardcoding
      };

      // Load existing submissions, append new one
      const existing = (await kv.get("submissions")) || [];
      existing.unshift(entry); // newest first
      await kv.set("submissions", existing.slice(0, 500)); // keep last 500

      return res.status(200).json({ success: true, id: entry.id });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // GET — called by the email app to fetch all submissions
  if (req.method === "GET") {
    const auth = req.headers["authorization"];
    if (auth !== `Bearer ${SECRET}`) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const submissions = (await kv.get("submissions")) || [];
    return res.status(200).json({ submissions });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
