"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function sendLoginLink() {
    setErrorMsg(null);
    setSent(false);

    const e = email.trim();
    if (!e) {
      setErrorMsg("メールアドレスを入力してください。");
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({ email: e });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSent(true);
  }

  return (
    <div style={{ maxWidth: 420, margin: "80px auto", padding: 20, border: "1px solid #eee", borderRadius: 14 }}>
      <h2 style={{ marginTop: 0 }}>ログイン</h2>
      <p style={{ opacity: 0.75, lineHeight: 1.5 }}>
        メールに届くリンクでログインします（パスワード不要）。
      </p>

      <label style={{ fontSize: 12, opacity: 0.75 }}>メールアドレス</label>
      <input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #ddd", marginTop: 6 }}
      />

      <button
        onClick={sendLoginLink}
        style={{ marginTop: 10, width: "100%", padding: 12, borderRadius: 10, border: "1px solid #ddd", cursor: "pointer" }}
      >
        ログインリンクを送信
      </button>

      {sent && (
        <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: "#f5f5f5" }}>
          送信しました。メールを開いてリンクをクリックしてください。
        </div>
      )}

      {errorMsg && (
        <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: "#fff0f0", color: "crimson" }}>
          {errorMsg}
        </div>
      )}
    </div>
  );
}
