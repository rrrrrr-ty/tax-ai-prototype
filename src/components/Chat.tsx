"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

type ChatRole = "user" | "assistant";

type ChatMessage = {
  id: number;
  role: ChatRole;
  category: string;
  content: string;
  created_at: string;
};

const CATEGORIES = [
  "所得税（確定申告）",
  "消費税（インボイス含む）",
  "法人税",
  "源泉所得税（給与・報酬）",
  "年末調整",
  "相続税・贈与税",
  "経費・仕訳（会計/帳簿）",
  "その他",
] as const;
const PREFECTURES = [
  "北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県",
  "茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県",
  "新潟県","富山県","石川県","福井県","山梨県","長野県",
  "岐阜県","静岡県","愛知県","三重県",
  "滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県",
  "鳥取県","島根県","岡山県","広島県","山口県",
  "徳島県","香川県","愛媛県","高知県",
  "福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県",
] as const;


export default function Chat() {
  const [category, setCategory] =
    useState<(typeof CATEGORIES)[number]>("所得税（確定申告）");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [prefecture, setPrefecture] = useState("");
  const [city, setCity] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userId, setUserId] = useState<string | null>(null);

  const canSend = useMemo(
    () => input.trim().length > 0 && !loading,
    [input, loading]
  );

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id ?? null;
      setUserId(uid);

      if (!uid) return;

      const { data: rows, error } = await supabase
        .from("chat_messages")
        .select("id, role, category, content, created_at")
        .order("created_at", { ascending: true })
        .limit(200);

      if (!error && rows) setMessages(rows as ChatMessage[]);
    })();
  }, []);

  async function saveMessage(role: ChatRole, content: string, cat: string) {
    if (!userId) return;

    const { data, error } = await supabase
      .from("chat_messages")
      .insert([{ user_id: userId, role, category: cat, content }])
      .select("id, role, category, content, created_at")
      .single();

    if (error) {
      console.error(error);
      return;
    }
    if (data) setMessages((prev) => [...prev, data as ChatMessage]);
  }
function shouldRecommendAdvisor(text: string, cat: string) {
  const t = text;

  // 強い相談推奨（高リスク / 個別判断必須）
  const strong = [
    "脱税",
    "バレない",
    "隠す",
    "架空",
    "改ざん",
    "税務調査",
    "追徴",
    "延滞税",
    "加算税",
    "修正申告",
    "更正の請求",
    "否認",
    "相続",
    "贈与",
    "株式譲渡",
    "暗号資産",
    "海外",
  ];

  // 中くらい（条件次第で結論が変わりやすい）
  const medium = ["税額", "いくら", "節税", "最適", "期限", "遡って", "この場合"];

  const hitStrong = strong.some((w) => t.includes(w));
  const hitMedium = medium.some((w) => t.includes(w));

  // カテゴリ起因：相続・贈与・法人税は個別性が高い
  const catHigh = cat.includes("相続") || cat.includes("贈与") || cat.includes("法人税");

  // 長文かつmediumにヒット → 具体ケース相談になりやすい
  return hitStrong || catHigh || (hitMedium && t.length > 60);
}

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    setInput("");
    setLoading(true);

    await saveMessage("user", text, category);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message: text }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail || err?.error || `HTTP ${res.status}`);
      }

      const json = (await res.json()) as { answer: string };
      const answer = (json.answer || "").trim() || "（回答を生成できませんでした）";

      await saveMessage("assistant", answer, category);
      if (shouldRecommendAdvisor(text, category)) {
  const guide =
    "※個別事情で結論が変わりやすい内容です。必要なら税理士へ相談するのが安全です。\n" +
    "上部の「近くの税理士を探す（freee）」からすぐ探せます。\n" +
    "（都道府県を選ぶと絞り込めます）";
  await saveMessage("assistant", guide, category);
}

    } catch (e: any) {
      const msg = `エラー：${e?.message ?? String(e)}`;
      await saveMessage("assistant", msg, category);
    } finally {
      setLoading(false);
    }
  }

  async function clearMyHistory() {
    if (!userId) return;
    if (!confirm("自分のチャット履歴を全削除します。よろしいですか？")) return;

    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .eq("user_id", userId);

    if (error) {
      alert("削除に失敗しました。");
      console.error(error);
      return;
    }
    setMessages([]);
  }

function openFreeeSearch() {
  const base = "https://search-advisors.freee.co.jp/";
  const p = prefecture.trim();

  const qParts: string[] = [];
  if (p) qParts.push(p);
  qParts.push("税理士");

  const q = encodeURIComponent(qParts.join(" "));
  const url = `${base}?q=${q}`;

  window.open(url, "_blank", "noopener,noreferrer");
}



  return (
    <div style={{ maxWidth: 860, margin: "32px auto", padding: 16 }}>
      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <h2 style={{ margin: 0 }}>税務チャット（MVP）</h2>
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
<div style={{ display: "flex", gap: 10, marginTop: 10 }}>
  <select
    value={prefecture}
    onChange={(e) => setPrefecture(e.target.value)}
    style={selectStyle()}
  >
    <option value="">都道府県を選択</option>
    {PREFECTURES.map((p) => (
      <option key={p} value={p}>
        {p}
      </option>
    ))}
  </select>

  <input
    value={city}
    onChange={(e) => setCity(e.target.value)}
    placeholder="市区町村（任意）"
    style={inputStyle()}
  />
</div>

</div>

        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={openFreeeSearch} style={btn()}>
            近くの税理士を探す（freee）
          </button>
          <button onClick={clearMyHistory} style={btn({ background: "#2a2a2a" })}>
            履歴を全削除
          </button>
        </div>
      </div>
      

      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as any)}
          style={selectStyle()}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <button onClick={() => supabase.auth.signOut()} style={btn()}>
          ログアウト
        </button>
      </div>

      <div style={panel()}>
        <div
          style={{
            padding: 14,
            height: 420,
            overflow: "auto",
            borderBottom: "1px solid #222",
          }}
        >
          {messages.length === 0 ? (
            <div style={{ opacity: 0.7, lineHeight: 1.6 }}>
              まだ履歴がありません。下の入力欄から質問してみてください。
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>
                  [{m.category}] {m.role === "user" ? "あなた" : "AI"} /{" "}
                  {new Date(m.created_at).toLocaleString()}
                </div>
                <div
                  style={{
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.65,
                    padding: 10,
                    borderRadius: 12,
                    background: m.role === "user" ? "#151515" : "#101820",
                  }}
                >
                  {m.content}
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ display: "flex", gap: 10, padding: 14 }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="例）副業の売上が20万円以下でも確定申告は必要？"
            style={textareaStyle()}
            rows={3}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
            }}
          />
          <button
            disabled={!canSend}
            onClick={send}
            style={btn({ opacity: canSend ? 1 : 0.5 })}
          >
            {loading ? "送信中..." : "送信"}
          </button>
        </div>
      </div>

      <div style={{ marginTop: 10, fontSize: 12, opacity: 0.7, lineHeight: 1.6 }}>
        免責：本サービスは一般的な情報提供です。個別事情で結論が変わるため、重要な判断は税理士・国税庁等の公式情報をご確認ください。
        <br />
        送信：<b>Ctrl+Enter / Cmd+Enter</b> でも送れます。
      </div>
    </div>
  );
}

function panel(): React.CSSProperties {
  return {
    border: "1px solid #222",
    borderRadius: 16,
    overflow: "hidden",
    background: "#0b0b0b",
  };
}

function btn(extra: React.CSSProperties = {}): React.CSSProperties {
  return {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #333",
    background: "#111",
    color: "white",
    cursor: "pointer",
    ...extra,
  };
}

function selectStyle(): React.CSSProperties {
  return {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #333",
    background: "#0f0f0f",
    color: "white",
  };
}

function textareaStyle(): React.CSSProperties {
  return {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    border: "1px solid #333",
    background: "#0f0f0f",
    color: "white",
    resize: "vertical",
  };
}
function inputStyle(): React.CSSProperties {
  return {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #333",
    background: "#0f0f0f",
    color: "white",
  };
}
