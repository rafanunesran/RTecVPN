// Versão mais recente publicada no GitHub, com cache na CDN da Vercel.
// Evita o limite de 60 consultas por hora por IP da API do GitHub quando muita gente abre a página.
// Se a versão mais nova não tiver o instalador de alguma plataforma (ex.: o build falhou no meio),
// completa com o arquivo da versão anterior mais recente que tiver, para nenhum botão ficar sem download.
const API = "https://api.github.com/repos/rafanunesran/RTecVPN/releases?per_page=10";
const KINDS = ["-setup.exe", ".exe", ".msi", ".apk", ".dmg", ".pkg", ".appimage", ".deb", ".rpm", ".tar.gz"];

type Asset = { name: string; size: number; browser_download_url: string };
type Release = { tag_name: string; published_at: string; draft: boolean; prerelease: boolean; assets: Asset[] };

const kindOf = (name: string) => KINDS.find((k) => name.toLowerCase().endsWith(k));

export async function GET(): Promise<Response> {
  try {
    const r = await fetch(API, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "RTecVPN-site" },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
    const releases = ((await r.json()) as Release[]).filter((x) => !x.draft && !x.prerelease);
    if (!releases.length) throw new Error("nenhuma versão publicada");

    const seen = new Set<string>();
    const assets: Asset[] = [];
    for (const rel of releases) {
      const found = new Set<string>();
      for (const a of rel.assets) {
        const k = kindOf(a.name);
        if (!k || seen.has(k)) continue;
        found.add(k);
        assets.push({ name: a.name, size: a.size, browser_download_url: a.browser_download_url });
      }
      found.forEach((k) => seen.add(k));
    }
    return Response.json(
      { tag_name: releases[0].tag_name, published_at: releases[0].published_at, assets },
      { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=86400" } },
    );
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, {
      status: 502, headers: { "Cache-Control": "no-store" },
    });
  }
}
