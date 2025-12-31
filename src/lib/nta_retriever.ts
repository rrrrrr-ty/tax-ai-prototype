import { NTA_SOURCES, type NtaSource } from "./nta_sources";

type Scored = { s: NtaSource; hit: number };

export function pickNtaSources(category: string, message: string): NtaSource[] {
  const text = `${category} ${message}`;

  const scored: Scored[] = NTA_SOURCES.map((s: NtaSource) => {
    const hit = s.keywords.reduce((acc: number, k: string) => {
      return text.includes(k) ? acc + 1 : acc;
    }, 0);

    return { s, hit };
  })
    .filter((x: Scored) => x.hit > 0)
    .sort((a: Scored, b: Scored) => b.hit - a.hit);

  return scored.slice(0, 2).map((x: Scored) => x.s);
}

export function buildRetrievalContext(sources: NtaSource[]): string {
  if (sources.length === 0) return "";

  return sources
    .map((s: NtaSource) => {
      return `【候補】${s.title}\nURL: ${s.url}\n（このページ内で該当しそうな箇所を確認してください）`;
    })
    .join("\n\n");
}
