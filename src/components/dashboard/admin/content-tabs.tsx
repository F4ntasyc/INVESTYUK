"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { MarkdownView } from "@/components/content/markdown-view";
import { ConfirmButton } from "@/components/dashboard/ui/confirm-button";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { StatusBadge } from "@/components/dashboard/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteArticleAction,
  deleteFaqAction,
  deleteProcedureAction,
  saveArticleAction,
  saveFaqAction,
  saveProcedureAction,
} from "@/lib/actions/dashboard-content";
import type { PublishStatus } from "@/generated/prisma/client";

type ProcedureRow = {
  id: number;
  stepOrder: number;
  titleId: string;
  titleEn: string;
  contentId: string;
  contentEn: string;
};

type FaqRow = {
  id: number;
  questionId: string;
  questionEn: string;
  answerId: string;
  answerEn: string;
  sortOrder: number;
};

type ArticleRow = {
  id: number;
  slug: string;
  titleId: string;
  titleEn: string;
  excerptId: string;
  excerptEn: string;
  contentId: string;
  contentEn: string;
  category: string;
  status: PublishStatus;
};

type Props = {
  procedures: ProcedureRow[];
  faqs: FaqRow[];
  articles: ArticleRow[];
};

export function ContentTabs({ procedures, faqs, articles }: Props) {
  const t = useTranslations("dashboardAdmin.content");
  const tc = useTranslations("dashboard.common");
  const ts = useTranslations("dashboard.statuses");
  const en = useLocale() === "en";
  const [tab, setTab] = useState<"procedures" | "faqs" | "articles">("procedures");
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, startTransition] = useTransition();

  const [editingProcedure, setEditingProcedure] = useState<ProcedureRow | null>(null);
  const [editingFaq, setEditingFaq] = useState<FaqRow | null>(null);
  const [editingArticle, setEditingArticle] = useState<ArticleRow | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [contentIdDraft, setContentIdDraft] = useState("");
  const [contentEnDraft, setContentEnDraft] = useState("");

  function selectArticleForEdit(a: ArticleRow) {
    setEditingArticle(a);
    setContentIdDraft(a.contentId);
    setContentEnDraft(a.contentEn);
    setPreviewOpen(false);
  }

  function resetArticleForm() {
    setEditingArticle(null);
    setContentIdDraft("");
    setContentEnDraft("");
    setPreviewOpen(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(["procedures", "faqs", "articles"] as const).map((k) => (
          <Button
            key={k}
            type="button"
            variant={tab === k ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setTab(k);
              setMsg(null);
            }}
          >
            {k === "procedures" ? t("tabProcedures") : k === "faqs" ? t("tabFaqs") : t("tabArticles")}
          </Button>
        ))}
      </div>

      {msg ? <FlashBanner tone={msg.tone} message={msg.text} /> : null}

      {tab === "procedures" ? (
        <div className="space-y-5">
          <form
            key={`proc-${editingProcedure?.id ?? "new"}`}
            action={(fd) =>
              startTransition(async () => {
                const res = await saveProcedureAction(fd);
                if (res.ok) {
                  setEditingProcedure(null);
                  setMsg({ tone: "success", text: tc("saved") });
                } else {
                  setMsg({ tone: "error", text: tc("error") });
                }
              })
            }
            className="grid gap-3 rounded-card border border-border bg-white p-5 shadow-card sm:grid-cols-2"
          >
            {editingProcedure ? <input type="hidden" name="id" value={editingProcedure.id} /> : null}
            <h2 className="text-sm font-bold text-navy sm:col-span-2">
              {editingProcedure ? t("editProcedure") : t("tabProcedures")}
            </h2>
            <Input
              name="stepOrder"
              type="number"
              min={1}
              defaultValue={editingProcedure?.stepOrder ?? procedures.length + 1}
              placeholder={t("order")}
              required
            />
            <span />
            <Input name="titleId" defaultValue={editingProcedure?.titleId ?? ""} placeholder={t("titleId")} required />
            <Input name="titleEn" defaultValue={editingProcedure?.titleEn ?? ""} placeholder={t("titleEn")} required />
            <Textarea name="contentId" defaultValue={editingProcedure?.contentId ?? ""} placeholder={t("contentId")} rows={3} required />
            <Textarea name="contentEn" defaultValue={editingProcedure?.contentEn ?? ""} placeholder={t("contentEn")} rows={3} required />
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="submit" disabled={busy}>
                {editingProcedure ? tc("save") : t("add")}
              </Button>
              {editingProcedure ? (
                <Button type="button" variant="outline" onClick={() => setEditingProcedure(null)}>
                  {tc("cancel")}
                </Button>
              ) : null}
            </div>
          </form>

          <ul className="divide-y divide-border rounded-card border border-border bg-white shadow-card">
            {procedures.map((p) => (
              <li key={p.id} className="flex flex-wrap items-start justify-between gap-4 p-4 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy">
                    #{p.stepOrder} {en ? p.titleEn : p.titleId}
                  </p>
                  <p className="mt-1 text-text-2">{en ? p.contentEn : p.contentId}</p>
                </div>
                <div className="inline-flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => setEditingProcedure(p)}
                  >
                    {tc("edit")}
                  </Button>
                  <ConfirmButton
                    label={tc("delete")}
                    confirmLabel={tc("confirm")}
                    cancelLabel={tc("cancel")}
                    disabled={busy}
                    onConfirm={() => startTransition(() => deleteProcedureAction(p.id))}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "faqs" ? (
        <div className="space-y-5">
          <form
            key={`faq-${editingFaq?.id ?? "new"}`}
            action={(fd) =>
              startTransition(async () => {
                const res = await saveFaqAction(fd);
                if (res.ok) {
                  setEditingFaq(null);
                  setMsg({ tone: "success", text: tc("saved") });
                } else {
                  setMsg({ tone: "error", text: tc("error") });
                }
              })
            }
            className="grid gap-3 rounded-card border border-border bg-white p-5 shadow-card sm:grid-cols-2"
          >
            {editingFaq ? <input type="hidden" name="id" value={editingFaq.id} /> : null}
            <h2 className="text-sm font-bold text-navy sm:col-span-2">
              {editingFaq ? t("editFaq") : t("tabFaqs")}
            </h2>
            <Input name="questionId" defaultValue={editingFaq?.questionId ?? ""} placeholder={t("questionId")} required />
            <Input name="questionEn" defaultValue={editingFaq?.questionEn ?? ""} placeholder={t("questionEn")} required />
            <Textarea name="answerId" defaultValue={editingFaq?.answerId ?? ""} placeholder={t("answerId")} rows={3} required />
            <Textarea name="answerEn" defaultValue={editingFaq?.answerEn ?? ""} placeholder={t("answerEn")} rows={3} required />
            <Input name="sortOrder" type="number" defaultValue={editingFaq?.sortOrder ?? faqs.length + 1} />
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="submit" disabled={busy}>
                {editingFaq ? tc("save") : t("add")}
              </Button>
              {editingFaq ? (
                <Button type="button" variant="outline" onClick={() => setEditingFaq(null)}>
                  {tc("cancel")}
                </Button>
              ) : null}
            </div>
          </form>

          <ul className="divide-y divide-border rounded-card border border-border bg-white shadow-card">
            {faqs.map((f) => (
              <li key={f.id} className="flex flex-wrap items-start justify-between gap-4 p-4 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy">{en ? f.questionEn : f.questionId}</p>
                  <p className="mt-1 text-text-2">{en ? f.answerEn : f.answerId}</p>
                </div>
                <div className="inline-flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => setEditingFaq(f)}
                  >
                    {tc("edit")}
                  </Button>
                  <ConfirmButton
                    label={tc("delete")}
                    confirmLabel={tc("confirm")}
                    cancelLabel={tc("cancel")}
                    disabled={busy}
                    onConfirm={() => startTransition(() => deleteFaqAction(f.id))}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "articles" ? (
        <div className="space-y-5">
          <form
            key={`article-${editingArticle?.id ?? "new"}`}
            action={(fd) =>
              startTransition(async () => {
                const res = await saveArticleAction(fd);
                if (res.ok) {
                  resetArticleForm();
                  setMsg({ tone: "success", text: tc("saved") });
                } else {
                  setMsg({ tone: "error", text: tc("error") });
                }
              })
            }
            className="grid gap-3 rounded-card border border-border bg-white p-5 shadow-card sm:grid-cols-2"
          >
            {editingArticle ? <input type="hidden" name="id" value={editingArticle.id} /> : null}
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
              <h2 className="text-sm font-bold text-navy">
                {editingArticle ? t("editArticle") : t("tabArticles")}
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewOpen((v) => !v)}
              >
                {previewOpen ? t("hidePreview") : t("preview")}
              </Button>
            </div>
            <Input name="slug" defaultValue={editingArticle?.slug ?? ""} placeholder={t("slug")} required className="font-mono" />
            <select
              name="category"
              defaultValue={editingArticle?.category ?? "dasar"}
              className="h-11 rounded-full border border-input bg-white px-4 text-sm"
            >
              {["dasar", "perizinan", "analisis", "kemitraan", "risiko", "daerah"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <Input name="titleId" defaultValue={editingArticle?.titleId ?? ""} placeholder={t("titleId")} required />
            <Input name="titleEn" defaultValue={editingArticle?.titleEn ?? ""} placeholder={t("titleEn")} required />
            <Input name="excerptId" defaultValue={editingArticle?.excerptId ?? ""} placeholder={t("excerptId")} />
            <Input name="excerptEn" defaultValue={editingArticle?.excerptEn ?? ""} placeholder={t("excerptEn")} />
            <Textarea
              name="contentId"
              value={contentIdDraft}
              onChange={(e) => setContentIdDraft(e.target.value)}
              placeholder={t("contentId")}
              rows={6}
              required
            />
            <Textarea
              name="contentEn"
              value={contentEnDraft}
              onChange={(e) => setContentEnDraft(e.target.value)}
              placeholder={t("contentEn")}
              rows={6}
              required
            />
            {previewOpen ? (
              <div className="grid gap-4 rounded-xl border border-border bg-section p-4 sm:col-span-2 lg:grid-cols-2">
                <div className="space-y-2 rounded-lg bg-white p-4">
                  <p className="text-xs font-bold uppercase text-text-2">{t("contentId")}</p>
                  <MarkdownView content={contentIdDraft} />
                </div>
                <div className="space-y-2 rounded-lg bg-white p-4">
                  <p className="text-xs font-bold uppercase text-text-2">{t("contentEn")}</p>
                  <MarkdownView content={contentEnDraft} />
                </div>
              </div>
            ) : null}
            <select
              name="status"
              defaultValue={editingArticle?.status ?? "DRAFT"}
              className="h-11 rounded-full border border-input bg-white px-4 text-sm"
            >
              <option value="DRAFT">{ts("DRAFT")}</option>
              <option value="PUBLISHED">{ts("PUBLISHED")}</option>
              <option value="ARCHIVED">{ts("ARCHIVED")}</option>
            </select>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>
                {editingArticle ? tc("save") : t("add")}
              </Button>
              {editingArticle ? (
                <Button type="button" variant="outline" onClick={resetArticleForm}>
                  {tc("cancel")}
                </Button>
              ) : null}
            </div>
          </form>

          <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-section text-xs uppercase text-text-2">
                  <th className="p-3">{en ? t("titleEn") : t("titleId")}</th>
                  <th className="p-3">{t("category")}</th>
                  <th className="p-3">{t("status")}</th>
                  <th className="p-3 text-right">{tc("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {articles.map((a) => (
                  <tr key={a.id} className="hover:bg-section/50">
                    <td className="p-3 font-semibold text-navy">{en ? a.titleEn : a.titleId}</td>
                    <td className="p-3 text-xs text-text-2">{a.category}</td>
                    <td className="p-3">
                      <StatusBadge status={a.status} label={ts(a.status)} />
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => selectArticleForEdit(a)}
                        >
                          {tc("edit")}
                        </Button>
                        <ConfirmButton
                          label={tc("delete")}
                          confirmLabel={tc("confirm")}
                          cancelLabel={tc("cancel")}
                          disabled={busy}
                          onConfirm={() => startTransition(() => deleteArticleAction(a.id))}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
