"use client";

import "@/lib/i18n";
import { MessageCircle, Send } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

type CommentItem = {
  id: number;
  nickname: string;
  content: string;
  create_time?: string;
};

const API = `${process.env.NEXT_PUBLIC_API_ORIGIN || "http://127.0.0.1:9105"}/api`;

export default function CommentBox({ articleId }: { articleId: string | number }) {
  const { t, i18n } = useTranslation("common");
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");

  const loadComments = useCallback(async () => {
    const response = await fetch(`${API}/comment/article/${articleId}`);
    const json = await response.json();
    setComments(json?.data || []);
  }, [articleId]);

  useEffect(() => {
    loadComments().catch(() => setComments([]));
  }, [loadComments]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    const response = await fetch(`${API}/comment/article/${articleId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nickname, email, content }),
    });
    const json = await response.json();
    if (json?.code === 200) {
      setContent("");
      setMessage(t("commentSuccess"));
      await loadComments();
    } else {
      setMessage(json?.message || t("commentFailed"));
    }
  };

  return (
    <section className="glass-panel mt-10 rounded-[28px] p-5 md:p-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800 dark:text-white">
            <MessageCircle className="h-5 w-5 text-pink-500" />
            {t("comments")}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{t("commentIntro")}</p>
        </div>
        <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-semibold text-pink-600 dark:bg-pink-500/20 dark:text-pink-100">
          {t("commentCount", { count: comments.length })}
        </span>
      </div>

      <form onSubmit={submit} className="grid gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            placeholder={t("nickname")}
            className="soft-input"
            required
          />
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t("emailOptional")}
            className="soft-input"
            type="email"
          />
        </div>
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder={t("commentPlaceholder")}
          className="soft-input min-h-28 resize-y"
          required
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-pink-500">{message}</span>
          <button type="submit" className="primary-pill">
            <Send className="h-4 w-4" />
            {t("submit")}
          </button>
        </div>
      </form>

      <div className="mt-6 space-y-3">
        {comments.map((comment, index) => (
          <motion.div
            key={comment.id}
            className="rounded-2xl bg-white/60 p-4 ring-1 ring-white/70 dark:bg-white/10 dark:ring-white/10"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
          >
            <div className="mb-1 flex items-center justify-between gap-3">
              <strong className="text-sm text-slate-700 dark:text-white">{comment.nickname}</strong>
              <span className="text-xs text-slate-400">
                {comment.create_time ? new Date(Number(comment.create_time)).toLocaleString(i18n.resolvedLanguage || i18n.language) : ""}
              </span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-200">{comment.content}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
