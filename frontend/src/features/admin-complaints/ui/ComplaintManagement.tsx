import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Complaint, ComplaintTopic } from "../../../entities/complaint/model/types";
import { deleteComplaint, getComplaints } from "../../../entities/complaint/api/complaintsApi";
import { readableApiError } from "../../../shared/api/client";
import "./ComplaintManagement.css";

const topicTranslationKeys = {
  product_quality: "complaint.topicProduct",
  order_payment: "complaint.topicOrder",
  delivery: "complaint.topicDelivery",
  service: "complaint.topicService",
  website: "complaint.topicWebsite",
  other: "complaint.topicOther",
} as const satisfies Record<ComplaintTopic, string>;

export function ComplaintManagement() {
  const { t, i18n } = useTranslation();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingComplaintId, setDeletingComplaintId] = useState<number | null>(null);
  const locale = i18n.resolvedLanguage === "uk" ? "uk-UA" : "en-US";

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    getComplaints()
      .then((loadedComplaints) => {
        if (active) setComplaints(loadedComplaints);
      })
      .catch((requestError) => {
        if (active) setError(readableApiError(requestError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const refresh = useCallback(() => setReloadKey((current) => current + 1), []);

  const handleDelete = async (complaint: Complaint) => {
    const confirmed = window.confirm(
      t("adminComplaints.deleteConfirm", { name: complaint.full_name }),
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingComplaintId(complaint.id);
    try {
      await deleteComplaint(complaint.id);
      setComplaints((current) => current.filter((item) => item.id !== complaint.id));
      setSuccess(t("adminComplaints.deleted"));
    } catch (deleteError) {
      setError(readableApiError(deleteError));
    } finally {
      setDeletingComplaintId(null);
    }
  };

  const filteredComplaints = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    if (!normalizedSearch) return complaints;

    return complaints.filter((complaint) => {
      const searchableText = [
        complaint.full_name,
        complaint.email,
        complaint.phone,
        complaint.topic,
        complaint.order_number,
        complaint.message,
      ]
        .join(" ")
        .toLocaleLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [complaints, search]);

  const formatDate = (value: string) =>
    new Date(value).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });

  return (
    <section className="admin-complaint-management">
      <div className="admin-page-heading">
        <div>
          <span className="admin-kicker">{t("adminComplaints.kicker")}</span>
          <h1>{t("adminComplaints.title")}<span>.</span></h1>
          <p>{t("adminComplaints.description")}</p>
        </div>
        <button
          type="button"
          className="admin-button admin-button--quiet"
          onClick={refresh}
          disabled={isLoading}
        >
          {isLoading ? t("adminComplaints.refreshing") : t("adminComplaints.refresh")}
        </button>
      </div>

      {error && <div className="admin-alert" role="alert">{error}</div>}
      {success && <div className="admin-alert admin-alert--success" role="status">{success}</div>}

      <section className="admin-complaint-panel">
        <div className="admin-complaint-panel-heading">
          <div>
            <span className="admin-kicker">{t("adminComplaints.inbox")}</span>
            <h2>
              {t("adminComplaints.received")}
              <small>{isLoading ? "…" : complaints.length}</small>
            </h2>
          </div>
          <label className="admin-complaint-search">
            <span>{t("adminComplaints.searchLabel")}</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("adminComplaints.searchPlaceholder")}
            />
          </label>
        </div>

        <div className="admin-complaint-results" aria-live="polite" aria-busy={isLoading}>
          {isLoading ? (
            <p className="admin-complaint-empty">{t("adminComplaints.loading")}</p>
          ) : filteredComplaints.length === 0 ? (
            <p className="admin-complaint-empty">
              {complaints.length === 0 ? t("adminComplaints.empty") : t("adminComplaints.noResults")}
            </p>
          ) : (
            <div className="admin-complaint-list">
              {filteredComplaints.map((complaint) => (
                <article className="admin-complaint-card" key={complaint.id}>
                  <div className="admin-complaint-card-heading">
                    <div>
                      <h3>{complaint.full_name}</h3>
                      <span className="admin-complaint-topic">
                        {t(topicTranslationKeys[complaint.topic] ?? topicTranslationKeys.other)}
                      </span>
                    </div>
                    <div className="admin-complaint-card-actions">
                      <time dateTime={complaint.created_at}>{formatDate(complaint.created_at)}</time>
                      <button
                        type="button"
                        className="admin-complaint-delete"
                        onClick={() => void handleDelete(complaint)}
                        disabled={deletingComplaintId !== null}
                        aria-label={t("adminComplaints.deleteAria", { name: complaint.full_name })}
                      >
                        {deletingComplaintId === complaint.id
                          ? t("adminComplaints.deleting")
                          : t("adminComplaints.delete")}
                      </button>
                    </div>
                  </div>

                  <div className="admin-complaint-contacts">
                    <a href={`mailto:${complaint.email}`}>
                      <span>{t("adminComplaints.email")}</span>
                      {complaint.email}
                    </a>
                    <div>
                      <span>{t("adminComplaints.phone")}</span>
                      {complaint.phone ? (
                        <a href={`tel:${complaint.phone}`}>{complaint.phone}</a>
                      ) : (
                        <span className="admin-complaint-not-provided">{t("adminComplaints.notProvided")}</span>
                      )}
                    </div>
                  </div>

                  {complaint.order_number && (
                    <p className="admin-complaint-order">
                      <span>{t("adminComplaints.orderNumber")}</span>
                      {complaint.order_number}
                    </p>
                  )}

                  <div className="admin-complaint-message">
                    <span>{t("adminComplaints.message")}</span>
                    <p>{complaint.message}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </section>
  );
}
