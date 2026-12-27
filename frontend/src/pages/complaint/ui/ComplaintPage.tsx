import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import "./ComplaintPage.css";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { ApiError, api, readableApiError } from "../../../shared/api/client";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";
import { DropdownSelect } from "../../../shared/ui/dropdown-select/DropdownSelect";

interface ComplaintInput {
  full_name: string;
  email: string;
  phone: string;
  topic: string;
  order_number: string;
  message: string;
}

const initialForm: ComplaintInput = {
  full_name: "",
  email: "",
  phone: "",
  topic: "product_quality",
  order_number: "",
  message: "",
};

const topicTranslationKeys = {
  product_quality: "complaint.topicProduct",
  order_payment: "complaint.topicOrder",
  delivery: "complaint.topicDelivery",
  service: "complaint.topicService",
  website: "complaint.topicWebsite",
  other: "complaint.topicOther",
} as const;
const topics = Object.keys(topicTranslationKeys) as Array<keyof typeof topicTranslationKeys>;

type ComplaintError =
  | { type: "rateLimit" }
  | { type: "message"; message: string };

export function ComplaintPage() {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState<ComplaintInput>({
    ...initialForm,
    full_name: user?.first_name || user?.username || "",
    email: user?.email || "",
  });
  const [error, setError] = useState<ComplaintError | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      full_name: current.full_name || user.first_name || user.username,
      email: current.email || user.email,
    }));
  }, [user]);

  const update = (field: keyof ComplaintInput, value: string) => setForm((current) => ({ ...current, [field]: value }));
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setError(null);
    setSuccess(false);
    setSubmitting(true);
    try {
      await api.post("/complaints/", form);
      setSuccess(true);
      setForm((current) => ({ ...initialForm, full_name: current.full_name, email: current.email }));
    } catch (submitError) {
      setError(
        submitError instanceof ApiError && submitError.status === 429
          ? { type: "rateLimit" }
          : { type: "message", message: readableApiError(submitError) },
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageCover
        className="complaint-cover"
        number={t("complaint.coverNumber")}
        title={t("complaint.coverTitle")}
        emphasis={t("complaint.coverEmphasis")}
        description={t("complaint.coverDescription")}
      >
        <span className="complaint-cover-mark" aria-hidden="true">RH<span>✳</span></span>
      </PageCover>
      <section className="complaint-section section-space">
        <div className="wrap complaint-layout">
          <aside className="complaint-aside reveal">
            <div className="section-label"><span>01</span> / {t("complaint.weListen")}</div>
            <h2>{t("complaint.headlineStart")}<br /><em>{t("complaint.headlineEmphasis")}</em></h2>
            <p className="complaint-lead">{t("complaint.lead")}</p>
            <div className="complaint-steps">
              <div className="complaint-step">
                <span>01</span>
                <div>
                  <strong>{t("complaint.stepOneTitle")}</strong>
                  <p>{t("complaint.stepOneBody")}</p>
                </div>
              </div>
              <div className="complaint-step">
                <span>02</span>
                <div>
                  <strong>{t("complaint.stepTwoTitle")}</strong>
                  <p>{t("complaint.stepTwoBody")}</p>
                </div>
              </div>
              <div className="complaint-step">
                <span>03</span>
                <div>
                  <strong>{t("complaint.stepThreeTitle")}</strong>
                  <p>{t("complaint.stepThreeBody")}</p>
                </div>
              </div>
            </div>
            <div className="complaint-note">
              <span className="complaint-note-icon" aria-hidden="true">✳</span>
              <p><strong>{t("complaint.noteTitle")}</strong><br />{t("complaint.noteBody")}</p>
            </div>
          </aside>
          <div className="complaint-form-wrap reveal">
            <div className="complaint-form-heading">
              <div>
                <span className="complaint-kicker">{t("complaint.customerCare")}</span>
                <h2>{t("complaint.formTitle")}</h2>
              </div>
              <span className="complaint-form-index" aria-hidden="true">RH</span>
            </div>
            {
              success && (
                <div className="complaint-success" role="status">
                  <span>✓</span>
                  <p>{t("complaint.success")}</p>
                </div>
              )
            }
            {
              error && (
                <div className="complaint-error-summary" role="alert">
                  {error.type === "rateLimit" ? t("complaint.rateLimit") : error.message}
                </div>
              )
            }
            {isLoading ? (
              <p className="complaint-auth-loading" role="status">{t("common.loading")}</p>
            ) : user ? (
              <form className="complaint-form" onSubmit={handleSubmit}>
                <div className="complaint-field-grid">
                  <div className="complaint-field">
                    <label htmlFor="complaint-name">{t("complaint.fullName")}</label>
                    <input
                      id="complaint-name"
                      className="complaint-control"
                      value={form.full_name}
                      onChange={(event) => update("full_name", event.target.value)}
                      minLength={2}
                      maxLength={120}
                      autoComplete="name"
                      required
                    />
                  </div>
                  <div className="complaint-field">
                    <label htmlFor="complaint-email">{t("complaint.email")}</label>
                    <input
                      id="complaint-email"
                      className="complaint-control"
                      type="email"
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                  <div className="complaint-field complaint-field--optional">
                    <label htmlFor="complaint-phone">{t("complaint.phone")}</label>
                    <input
                      id="complaint-phone"
                      className="complaint-control"
                      type="tel"
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      autoComplete="tel"
                      maxLength={32}
                      placeholder="+380 ..."
                    />
                    <small className="complaint-help">{t("complaint.phoneHelp")}</small>
                  </div>
                  <div className="complaint-field complaint-field--required">
                    <label id="complaint-topic-label">{t("complaint.topic")}</label>
                    <DropdownSelect
                      ariaLabelledBy="complaint-topic-label"
                      className="complaint-topic-select"
                      triggerClassName="complaint-topic-select__trigger"
                      menuClassName="complaint-topic-select__menu"
                      optionClassName="complaint-topic-select__option"
                      value={form.topic}
                      onChange={(value) => update("topic", value)}
                      required
                      options={topics.map((value, index) => ({
                        value,
                        label: (
                          <span className="complaint-topic-option-content">
                            <span className="complaint-topic-option-index">{String(index + 1).padStart(2, "0")}</span>
                            <span>{t(topicTranslationKeys[value])}</span>
                          </span>
                        ),
                        triggerLabel: t(topicTranslationKeys[value]),
                      }))}
                    />
                  </div>
                  <div className="complaint-field complaint-field-wide complaint-field--optional">
                    <label htmlFor="complaint-order">{t("complaint.orderNumber")}</label>
                    <input
                      id="complaint-order"
                      className="complaint-control"
                      value={form.order_number}
                      onChange={(event) => update("order_number", event.target.value)}
                      maxLength={64}
                      placeholder={t("complaint.orderPlaceholder")}
                    />
                    <small className="complaint-help">{t("complaint.orderHelp")}</small>
                  </div>
                  <div className="complaint-field complaint-field-wide">
                    <label htmlFor="complaint-message">{t("complaint.message")}</label>
                    <textarea
                      id="complaint-message"
                      className="complaint-control complaint-textarea"
                      value={form.message}
                      onChange={(event) => update("message", event.target.value)}
                      minLength={10}
                      rows={6}
                      required
                      placeholder={t("complaint.messagePlaceholder")}
                    />
                    <small className="complaint-help">{t("complaint.messageHelp")}</small>
                  </div>
                </div>
                <div className="complaint-form-bottom">
                  <p>{t("complaint.privacy")}</p>
                  <button className="button button-honey complaint-submit" type="submit" disabled={submitting}>
                    {submitting ? t("complaint.submitting") : t("complaint.submit")}
                    <span><ArrowIcon direction="up-right" /></span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="complaint-auth-required" role="status">
                <h3>{t("complaint.signInRequiredTitle")}</h3>
                <p>{t("complaint.signInRequiredBody")}</p>
                <div className="complaint-auth-actions">
                  <Link className="button button-honey" to="/login" state={{ from: location.pathname }}>
                    {t("auth.login")} <span><ArrowIcon direction="up-right" /></span>
                  </Link>
                  <Link className="complaint-auth-register" to="/register" state={{ from: location.pathname }}>
                    {t("auth.createAccount")}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
