// Espelho da lista pública do VPN Gate, servido pela Vercel.
// Os apps tentam este endereço primeiro: ele é HTTPS, fica em cache na CDN da Vercel
// e funciona em redes que bloqueiam vpngate.net. Se falhar, os apps vão direto ao VPN Gate.
const SOURCES = ["https://www.vpngate.net/api/iphone/", "http://www.vpngate.net/api/iphone/"];
const MAX_BYTES = 4 * 1024 * 1024; // limite de resposta das funções da Vercel é 4,5 MB

export const maxDuration = 30;

export async function GET(): Promise<Response> {
  let last = "lista vazia";
  for (const url of SOURCES) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "RTecVPN" }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) { last = `HTTP ${r.status} em ${url}`; continue; }
      const text = await r.text();
      // Lista válida: tem o cabeçalho CSV e pelo menos uma linha de servidor.
      if (!text.includes("#HostName") || text.split("\n").length < 4) { last = `resposta inválida de ${url}`; continue; }
      if (text.length > MAX_BYTES) { last = "lista grande demais para a Vercel"; continue; }
      return new Response(text, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
          // 10 min fresca na CDN; depois serve a antiga enquanto atualiza, por até 1 dia.
          "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=86400",
        },
      });
    } catch (e) {
      last = `${url}: ${e instanceof Error ? e.message : String(e)}`;
    }
  }
  return new Response(`Não foi possível baixar a lista do VPN Gate: ${last}`, {
    status: 502,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
