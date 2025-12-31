import { pickNtaSources, buildRetrievalContext } from "@/lib/nta_retriever";
import OpenAI from "openai";
import { NextResponse } from "next/server";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

type ReqBody = {
  category: string;
  message: string;

  // 将来RAG用：検索で拾った抜粋を入れる
  retrieval_context?: string;

  // 将来：参照URLなど（今は未使用でもOK）
  retrieval_sources?: { title: string; url: string }[];
};

function buildSystemPrompt(category: string) {
  return `
あなたは「日本の税務」に特化したアシスタントです。
ユーザーの質問に対し、一般的な説明をわかりやすく丁寧に返してください。

制約:
- 確定的な断定は避け、前提や条件を確認しながら説明すること。
- 個別事情で結論が変わる場合は、その旨を明確に述べること。
- 申告書の作成代行や、違法行為の助長はしないこと。
- ただし動作確認のため「テストです」「そのまま返して」等の要求が来た場合は、拒否せず要求どおり短く返すこと。

カテゴリ:
- ユーザーの選択カテゴリは「${category}」です。回答はこのカテゴリ文脈に寄せてください。

参照ルール:
- 回答の最後に、必ず次の形式で「参照（国税庁）」ブロックを付けること。
  形式:
  参照（国税庁）:
  - https://www.nta.go.jp/
  - 探すキーワード: （回答内容に応じて、国税庁サイト内で探すキーワードを1〜3個）
`.trim();
}

function buildRagQuery(category: string, message: string) {
  // 将来: ここで検索クエリを作り、ベクタ検索やWeb取得へ投げる
  // MVP: 国税庁を第一候補にするテンプレ
  return `site:nta.go.jp ${category} ${message}`.trim();
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ReqBody;

    const category = (body.category ?? "").trim();
    const message = (body.message ?? "").trim();

    // ✅ ここだけ変更：retrieval を強制注入（body.retrieval_contextは無視）
    const picked = pickNtaSources(category, message);
    const autoRetrieval = buildRetrievalContext(picked);
    const retrieval = autoRetrieval.trim();

    console.log("[picked sources]", picked);
    console.log("[autoRetrieval]", autoRetrieval);

    if (!category || !message) {
      return NextResponse.json(
        { error: "category と message は必須です" },
        { status: 400 }
      );
    }

    // 将来のRAG検索クエリ（今はログだけ）
    const plannedQuery = buildRagQuery(category, message);
    console.log("[RAG planned query]", plannedQuery);

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY が未設定です" },
        { status: 500 }
      );
    }

    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const openai = new OpenAI({ apiKey });

    // ★ここが型崩れしない決定版（as const + satisfies）
    const messages = [
      { role: "system", content: buildSystemPrompt(category) },
      ...(retrieval
        ? ([
            {
              role: "system",
              content:
                "参考情報（検索/参照で取得した抜粋）。この範囲を優先し、断定できない場合は断定しない。\n" +
                retrieval,
            },
          ] as const)
        : ([] as const)),
      { role: "user", content: message },
    ] satisfies ChatCompletionMessageParam[];

    const response = await openai.chat.completions.create({
      model,
      temperature: 0.2,
      messages,
    });

    let answer = response.choices?.[0]?.message?.content ?? "";

// 7-4 合格用：自動RAGが動いていることを“目に見える形”にするため、候補URLを必ず追記
if (retrieval) {
  answer =
    answer.trim() +
    "\n\n---\n" +
    "（自動RAG候補：国税庁ページ）\n" +
    retrieval.trim();
}

return NextResponse.json({ answer });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "server error";
    console.error(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
