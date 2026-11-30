import { getStore } from "@netlify/blobs";

const ID = /^(tt\d{5,10}|tmdb-\d{3,9}|ph-[A-Za-z0-9_-]{3,40})$/;
const isVote = (v) => v === "like" || v === "dislike";
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  const store = getStore("movie-votes");

  if (req.method === "GET") {
    const url = new URL(req.url);
    const ids = (url.searchParams.get("ids") || "").split(",").filter((i) => ID.test(i)).slice(0, 100);
    const out = {};
    await Promise.all(
      ids.map(async (id) => {
        out[id] = (await store.get(id, { type: "json" })) || { like: 0, dislike: 0 };
      })
    );
    return json(out);
  }

  if (req.method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "bad json" }, 400);
    }
    const { id, vote, prev } = body || {};
    const voteOk = vote === null || isVote(vote);
    const prevOk = prev === null || prev === undefined || isVote(prev);
    if (!ID.test(id || "") || !voteOk || !prevOk) return json({ error: "bad request" }, 400);

    const cur = (await store.get(id, { type: "json" })) || { like: 0, dislike: 0 };
    if (isVote(prev)) cur[prev] = Math.max(0, (cur[prev] || 0) - 1);
    if (isVote(vote)) cur[vote] = (cur[vote] || 0) + 1;
    await store.setJSON(id, cur);
    return json(cur);
  }

  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/vote" };
