import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  createComplaintReply,
  getComplaintReplies,
  getComplaints,
  retryComplaintReplyEmail,
  updateComplaintStatus,
  type ComplaintEmailStatus,
  type ComplaintStatus,
  type SupportComplaint,
  type SupportReply,
} from "../api/complaintsApi";
import { readableApiError } from "../../../shared/api/client";
import "./ComplaintManagement.css";

const topicTranslationKeys = {
  product_quality: "complaint.topicProduct",
  order_payment: "complaint.topicOrder",
  delivery: "complaint.topicDelivery",
  service: "complaint.topicService",
  website: "complaint.topicWebsite",
  other: "complaint.topicOther",
} as const;

const statusTranslationKeys: Record<ComplaintStatus, "adminComplaints.statusNew" | "adminComplaints.statusInProgress" | "adminComplaints.statusResolved"> = {
  new: "adminComplaints.statusNew",
  in_progress: "adminComplaints.statusInProgress",
  resolved: "adminComplaints.statusResolved",
};

const emailStatusTranslationKeys: Record<ComplaintEmailStatus, "adminComplaints.emailPending" | "adminComplaints.emailSent" | "adminComplaints.emailFailed"> = {
  pending: "adminComplaints.emailPending",
  sent: "adminComplaints.emailSent",
  failed: "adminComplaints.emailFailed",
};

type StatusFilter = ComplaintStatus | "all";

export function ComplaintManagement() {
  const { t, i18n } = useTranslation();
  const [complaints, setComplaints] = useState<SupportComplaint[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [replies, setReplies] = useState<SupportReply[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchDraft, setSearchDraft] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [replyReloadKey, setReplyReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRepliesLoading, setIsRepliesLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [busyReplyId, setBusyReplyId] = useState<number | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const locale = i18n.resolvedLanguage === "uk" ? "uk-UA" : "en-US";
  const selectedComplaint = complaints.find((complaint) => complaint.id === selectedId) ?? null;

  const summary = useMemo(() => ({
    total: complaints.length,
    new: complaints.filter((complaint) => complaint.status === "new").length,
    inProgress: complaints.filter((complaint) => complaint.status === "in_progress").length,
  }), [complaints]);

  const formatDate = useCallback((value: string) => new Date(value).toLocaleString(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }), [locale]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    getComplaints({ status: statusFilter, search: searchTerm })
      .then((loadedComplaints) => {
        if (!active) return;
        setComplaints(loadedComplaints);
        setSelectedId((current) => (
          loadedComplaints.some((complaint) => complaint.id === current)
            ? current
            : loadedComplaints[0]?.id ?? null
        ));
      })
      .catch((requestError: unknown) => {
        if (active) setError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [statusFilter, searchTerm, reloadKey]);

  useEffect(() => {
    if (selectedId === null) {
      setReplies([]);
      setIsRepliesLoading(false);
      return;
    }

    let active = true;
    setIsRepliesLoading(true);
    getComplaintReplies(selectedId)
      .then((loadedReplies) => {
        if (active) setReplies(loadedReplies);
      })
      .catch((requestError: unknown) => {
        if (active) setError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setIsRepliesLoading(false);
      });

    return () => { active = false; };
  }, [selectedId, replyReloadKey]);

  const refresh = () => {
    setError("");
    setNotice("");
    setReloadKey((current) => current + 1);
    setReplyReloadKey((current) => current + 1);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchTerm(searchDraft.trim());
  };

  const changeStatus = async (nextStatus: ComplaintStatus) => {
    if (!selectedComplaint || nextStatus === selectedComplaint.status) return;
    setError("");
    setNotice("");
    setIsUpdatingStatus(true);
    try {
      const updated = await updateComplaintStatus(selectedComplaint.id, nextStatus);
      setComplaints((current) => current.map((complaint) => complaint.id === updated.id ? { ...complaint, ...updated } : complaint));
      setNotice(t("adminComplaints.statusSaved"));
      setReloadKey((current) => current + 1);
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const submitReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedComplaint || !replyDraft.trim()) return;

    setError("");
    setNotice("");
    setIsSending(true);
    try {
      const reply = await createComplaintReply(selectedComplaint.id, replyDraft.trim());
      setReplyDraft("");
      setNotice(reply.email_status === "sent"
        ? t("adminComplaints.replySent")
        : t("adminComplaints.replySavedEmailFailed"));
      if (selectedComplaint.status === "new" && statusFilter === "new") {
        setStatusFilter("in_progress");
      }
      setReloadKey((current) => current + 1);
      setReplyReloadKey((current) => current + 1);
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setIsSending(false);
    }
  };

  const retryEmail = async (reply: SupportReply) => {
    if (!selectedComplaint) return;
    setBusyReplyId(reply.id);
    setError("");
    setNotice("");
    try {
      const updated = await retryComplaintReplyEmail(selectedComplaint.id, reply.id);
      setReplies((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice(updated.email_status === "sent"
        ? t("adminComplaints.emailRetrySent")
        : t("adminComplaints.emailRetryFailed"));
    } catch (requestError) {
      setError(readableApiError(requestError));
    } finally {
      setBusyReplyId(null);
    }
  };

  return (
    <section className="admin-support-management">
      <div className="admin-page-heading admin-support-heading">
        <div>
          <span className="admin-kicker">{t("adminComplaints.kicker")}</span>
          <h1>{t("adminComplaints.title")}<span>.</span></h1>
          <p>{t("adminComplaints.description")}</p>
        </div>
        <button type="button" className="admin-button admin-button--quiet" onClick={refresh} disabled={isLoading || isRepliesLoading}>
          {t("adminComplaints.refresh")}
        </button>
      </div>

      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <div className="admin-support-stats">
        <article className="admin-support-stat">
          <span>{t("adminComplaints.matchingRequests")}</span>
          <strong>{isLoading ? "—" : summary.total}</strong>
        </article>
        <article className="admin-support-stat">
          <span>{t("adminComplaints.newRequests")}</span>
          <strong>{isLoading ? "—" : summary.new}</strong>
        </article>
        <article className="admin-support-stat">
          <span>{t("adminComplaints.inProgressRequests")}</span>
          <strong>{isLoading ? "—" : summary.inProgress}</strong>
        </article>
      </div>

      <div className="admin-support-workspace">
        <aside className="admin-support-inbox admin-support-panel">
          <div className="admin-support-panel-heading">
            <div>
              <span className="admin-kicker">{t("adminComplaints.inbox")}</span>
              <h2>{t("adminComplaints.requests")} <small>{isLoading ? "…" : complaints.length}</small></h2>
            </div>
          </div>

          <form className="admin-support-search" onSubmit={submitSearch}>
            <label className="admin-support-visually-hidden" htmlFor="admin-support-search">{t("adminComplaints.searchLabel")}</label>
            <input
              id="admin-support-search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder={t("adminComplaints.searchPlaceholder")}
              maxLength={120}
            />
            <button type="submit" className="admin-button admin-button--quiet">{t("adminComplaints.search")}</button>
          </form>

          <label className="admin-support-filter-label" htmlFor="admin-support-status-filter">{t("adminComplaints.filterByStatus")}</label>
          <select
            id="admin-support-status-filter"
            className="admin-support-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          >
            <option value="all">{t("adminComplaints.allStatuses")}</option>
            <option value="new">{t(statusTranslationKeys.new)}</option>
            <option value="in_progress">{t(statusTranslationKeys.in_progress)}</option>
            <option value="resolved">{t(statusTranslationKeys.resolved)}</option>
          </select>

          <div className="admin-support-ticket-list" aria-live="polite" aria-busy={isLoading}>
            {isLoading ? (
              <p className="admin-support-empty">{t("adminComplaints.loading")}</p>
            ) : complaints.length === 0 ? (
              <p className="admin-support-empty">{t("adminComplaints.empty")}</p>
            ) : complaints.map((complaint) => (
              <button
                type="button"
                className={`admin-support-ticket${complaint.id === selectedId ? " is-selected" : ""}`}
                key={complaint.id}
                onClick={() => { setSelectedId(complaint.id); setError(""); setNotice(""); }}
                aria-pressed={complaint.id === selectedId}
              >
                <span className="admin-support-ticket-topline">
                  <strong>#{complaint.id} · {complaint.full_name}</strong>
                  <time dateTime={complaint.created_at}>{new Date(complaint.created_at).toLocaleDateString(locale, { dateStyle: "medium" })}</time>
                </span>
                <span className="admin-support-ticket-email">{complaint.email}</span>
                <span className="admin-support-ticket-preview">{complaint.message}</span>
                <span className="admin-support-ticket-bottomline">
                  <span className={`admin-support-status is-${complaint.status}`}>{t(statusTranslationKeys[complaint.status])}</span>
                  <span className="admin-support-ticket-topic">{t(topicTranslationKeys[complaint.topic])}</span>
                  {complaint.replies_count > 0 && <span className="admin-support-reply-count">{t("adminComplaints.replyCount", { count: complaint.replies_count })}</span>}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="admin-support-detail admin-support-panel" aria-label={t("adminComplaints.requestDetails")}>
          {!selectedComplaint ? (
            <div className="admin-support-empty admin-support-empty-detail">
              <span className="admin-support-empty-mark" aria-hidden="true">RH</span>
              <h2>{t("adminComplaints.selectRequest")}</h2>
              <p>{t("adminComplaints.selectRequestDescription")}</p>
            </div>
          ) : (
            <>
              <header className="admin-support-detail-header">
                <div>
                  <span className="admin-kicker">{t("adminComplaints.requestNumber", { id: selectedComplaint.id })}</span>
                  <h2>{selectedComplaint.full_name}</h2>
                  <a href={`mailto:${selectedComplaint.email}`}>{selectedComplaint.email}</a>
                  {selectedComplaint.phone && <a href={`tel:${selectedComplaint.phone}`}>{selectedComplaint.phone}</a>}
                </div>
                <div className="admin-support-status-control">
                  <label htmlFor="admin-support-status">{t("adminComplaints.statusLabel")}</label>
                  <select
                    id="admin-support-status"
                    value={selectedComplaint.status}
                    disabled={isUpdatingStatus}
                    onChange={(event) => void changeStatus(event.target.value as ComplaintStatus)}
                  >
                    <option value="new">{t(statusTranslationKeys.new)}</option>
                    <option value="in_progress">{t(statusTranslationKeys.in_progress)}</option>
                    <option value="resolved">{t(statusTranslationKeys.resolved)}</option>
                  </select>
                </div>
              </header>

              <dl className="admin-support-metadata">
                <div><dt>{t("adminComplaints.topicLabel")}</dt><dd>{t(topicTranslationKeys[selectedComplaint.topic])}</dd></div>
                <div><dt>{t("adminComplaints.createdLabel")}</dt><dd>{formatDate(selectedComplaint.created_at)}</dd></div>
                {selectedComplaint.order_number && <div><dt>{t("adminComplaints.orderNumberLabel")}</dt><dd>{selectedComplaint.order_number}</dd></div>}
              </dl>

              <div className="admin-support-thread-heading">
                <div>
                  <span className="admin-kicker">{t("adminComplaints.conversation")}</span>
                  <h3>{t("adminComplaints.messageHistory")}</h3>
                </div>
                <span>{t("adminComplaints.replyCount", { count: replies.length })}</span>
              </div>

              <div className="admin-support-thread" aria-live="polite" aria-busy={isRepliesLoading}>
                <article className="admin-support-message is-customer-message">
                  <div className="admin-support-message-heading">
                    <strong>{selectedComplaint.full_name}</strong>
                    <time dateTime={selectedComplaint.created_at}>{formatDate(selectedComplaint.created_at)}</time>
                  </div>
                  <p>{selectedComplaint.message}</p>
                </article>
                {isRepliesLoading ? (
                  <p className="admin-support-thread-loading">{t("adminComplaints.loadingReplies")}</p>
                ) : replies.map((reply) => (
                  <article className="admin-support-message is-admin-message" key={reply.id}>
                    <div className="admin-support-message-heading">
                      <strong>{reply.author_name}</strong>
                      <time dateTime={reply.created_at}>{formatDate(reply.created_at)}</time>
                    </div>
                    <p>{reply.message}</p>
                    <div className="admin-support-email-line">
                      <span className={`admin-support-email-status is-${reply.email_status}`}>
                        {t(emailStatusTranslationKeys[reply.email_status])}
                      </span>
                      {reply.email_status === "failed" && (
                        <>
                          <span>{t("adminComplaints.emailFailedHelp")}</span>
                          <button
                            type="button"
                            className="admin-support-retry-button"
                            onClick={() => void retryEmail(reply)}
                            disabled={busyReplyId === reply.id}
                          >
                            {busyReplyId === reply.id ? t("adminComplaints.retrying") : t("adminComplaints.retryEmail")}
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <form className="admin-support-reply-form" onSubmit={(event) => void submitReply(event)}>
                <label htmlFor="admin-support-reply">{t("adminComplaints.yourReply")}</label>
                <textarea
                  id="admin-support-reply"
                  value={replyDraft}
                  onChange={(event) => setReplyDraft(event.target.value)}
                  placeholder={t("adminComplaints.replyPlaceholder")}
                  minLength={2}
                  maxLength={5000}
                  rows={5}
                  required
                />
                <div className="admin-support-reply-footer">
                  <small>{t("adminComplaints.replyEmailHint")}</small>
                  <button type="submit" className="admin-button admin-button--primary" disabled={isSending || !replyDraft.trim()}>
                    {isSending ? t("adminComplaints.sending") : t("adminComplaints.sendReply")}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </section>
  );
}
