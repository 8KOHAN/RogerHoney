import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";
import "./ContactsPage.css";

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.13.68-3.79-1.32-3.79-1.32-.5-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.62 1.2 3.26.91.1-.72.39-1.21.71-1.49-2.5-.28-5.12-1.25-5.12-5.56 0-1.23.44-2.23 1.15-3.02-.12-.28-.5-1.43.11-2.98 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.55.23 2.7.11 2.98.72.79 1.15 1.79 1.15 3.02 0 4.32-2.62 5.27-5.13 5.55.4.34.75 1 .75 2.01v3.03c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
    </svg>
  );
}

function RepositoryIcon() {
  return (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M16 26.5a7 7 0 0 1 7-7h18l7 8h25a7 7 0 0 1 7 7v34a7 7 0 0 1-7 7H23a7 7 0 0 1-7-7v-42Z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="m39 42-8 7 8 7M57 42l8 7-8 7M51 38l-6 22" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.44 2.72a1.65 1.65 0 0 0-1.7-.24L2.2 9.8a1.63 1.63 0 0 0 .13 3.1l4.75 1.48 1.8 5.64a1.62 1.62 0 0 0 2.85.49l2.64-3.34 4.7 3.43a1.63 1.63 0 0 0 2.57-1L23.8 4.4a1.65 1.65 0 0 0-1.36-1.68ZM18.7 6.63l-8.08 7.31a.8.8 0 0 0-.25.45l-.46 3.26-1.25-3.92 10.04-7.1Z" />
    </svg>
  );
}

function ComplaintIcon() {
  return (
    <svg viewBox="0 0 120 104" fill="none" aria-hidden="true">
      <path d="M22 12h61a12 12 0 0 1 12 12v27a12 12 0 0 1-12 12H51L31 79V63h-9a12 12 0 0 1-12-12V24a12 12 0 0 1 12-12Z" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M29 34h45M29 45h31" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="m88 68 9-5 9 5v11l-9 5-9-5V68Zm-18 16 9-5 9 5v11l-9 5-9-5V84Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

export function ContactsPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageCover
        className="contacts-cover"
        number={t("contacts.coverNumber")}
        title={t("contacts.coverTitle")}
        emphasis={t("contacts.coverEmphasis")}
        description={t("contacts.coverDescription")}
      />

      <section
        className="contacts-links-section"
        aria-labelledby="contacts-links-title"
      >
        <div className="wrap">
          <header className="contacts-links-heading">
            <span className="contacts-links-kicker">
              <span aria-hidden="true" />
              {t("contacts.channelsLabel")}
            </span>
            <h2 id="contacts-links-title">
              {t("contacts.channelsTitle")} <em>{t("contacts.channelsEmphasis")}</em>
            </h2>
            <p>{t("contacts.channelsDescription")}</p>
          </header>

          <div className="contacts-social-grid">
            <a
              className="contacts-social-link contacts-social-link-github"
              href="https://github.com/8KOHAN"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="contacts-social-topline">
                <span className="contacts-social-index">01 / GITHUB</span>
                <span className="contacts-social-mark"><GitHubIcon /></span>
              </span>
              <span className="contacts-social-content">
                <span className="contacts-social-type">{t("contacts.developerLabel")}</span>
                <span className="contacts-social-title">{t("contacts.developerTitle")}</span>
                <span className="contacts-social-description">
                  {t("contacts.developerDescription")}
                </span>
              </span>
              <span className="contacts-social-bottom">
                <span className="contacts-social-url">github.com/8KOHAN</span>
                <span className="contacts-social-arrow"><ArrowIcon size={17} /></span>
              </span>
            </a>

            <a
              className="contacts-social-link contacts-social-link-repository"
              href="https://github.com/8KOHAN/RogerHoney"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="contacts-social-topline">
                <span className="contacts-social-index">02 / SOURCE</span>
                <span className="contacts-social-mark"><RepositoryIcon /></span>
              </span>
              <span className="contacts-social-content">
                <span className="contacts-social-type">{t("contacts.repositoryLabel")}</span>
                <span className="contacts-social-title">{t("contacts.repositoryTitle")}</span>
                <span className="contacts-social-description">
                  {t("contacts.repositoryDescription")}
                </span>
              </span>
              <span className="contacts-social-bottom">
                <span className="contacts-social-url">github.com/8KOHAN/RogerHoney</span>
                <span className="contacts-social-arrow"><ArrowIcon size={17} /></span>
              </span>
            </a>

            <a
              className="contacts-social-link contacts-social-link-telegram"
              href="https://t.me/GeraltRoger"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="contacts-social-topline">
                <span className="contacts-social-index">03 / TELEGRAM</span>
                <span className="contacts-social-mark"><TelegramIcon /></span>
              </span>
              <span className="contacts-social-content">
                <span className="contacts-social-type">{t("contacts.telegramLabel")}</span>
                <span className="contacts-social-title">{t("contacts.telegramTitle")}</span>
                <span className="contacts-social-description">
                  {t("contacts.telegramDescription")}
                </span>
              </span>
              <span className="contacts-social-bottom">
                <span className="contacts-social-url">t.me/GeraltRoger</span>
                <span className="contacts-social-arrow"><ArrowIcon size={17} /></span>
              </span>
            </a>
          </div>

          <Link to="/complaint/" className="contacts-complaint-cta">
            <span className="contacts-complaint-kicker">{t("contacts.complaintLabel")}</span>
            <span className="contacts-complaint-copy">
              <strong>{t("contacts.complaintTitle")}</strong>
              <span>{t("contacts.complaintDescription")}</span>
            </span>
            <span className="contacts-complaint-art"><ComplaintIcon /></span>
            <span className="contacts-complaint-action">
              {t("contacts.complaintAction")}
              <ArrowIcon size={17} />
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
