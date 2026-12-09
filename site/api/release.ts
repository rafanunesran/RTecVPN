// Última versão publicada no GitHub, com cache na CDN da Vercel.
// Evita o limite de 60 consultas por hora por IP da API do GitHub quando muita gente abre a página.
const API = "https://api.github.com/repos/rafanunesran/RTecVPN/releases/latest";

export async function GET(): Promise<Response> {
  try {
    const r = await fetch(API, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "RTecVPN-site" },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
    const rel = (await r.json()) as {
      tag_name: string; published_at: string;
      assets: { name: string; size: number; browser_download_url: string }[];
    };
    const body = {
      tag_name: rel.tag_name,
      published_at: rel.published_at,
      assets: rel.assets.map(({ name, size, browser_download_url }) => ({ name, size, browser_download_url })),
    };
    return Response.json(body, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=86400",
      },
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, {
      status: 502, headers: { "Cache-Control": "no-store" },
    });
  }
}
