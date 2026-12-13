import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import "./ContactsPage.css";
import { Link } from "react-router-dom";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";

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
      <section className="contacts-section section-space">
        <div className="wrap contacts-layout">
          <div className="contacts-content reveal">
            <div className="section-label"><span>01</span> / {t("contacts.writeUs")}</div>
            <h2>{t("contacts.headlineStart")} <em>{t("contacts.headlineEmphasis")}</em></h2>
            <p className="contact-intro">{t("contacts.intro")}</p>
            <div className="contact-list">
              <div className="contact-row contact-row-static">
                <span>{t("contacts.locationLabel")}</span>
                <strong>{t("contacts.location")}</strong>
                <b>✳</b>
              </div>
              <Link to="/products/" className="contact-row">
                <span>{t("contacts.productsLabel")}</span>
                <strong>{t("contacts.viewCatalog")}</strong>
                <b><ArrowIcon direction="up-right" /></b>
              </Link>
              <Link to="/complaint/" className="contact-row">
                <span>{t("contacts.feedbackLabel")}</span>
                <strong>{t("contacts.sendFeedback")}</strong>
                <b><ArrowIcon direction="up-right" /></b>
              </Link>
            </div>
          </div>
          <aside className="contacts-photo reveal">
            <div className="contacts-photo-overlay" />
            <div className="contacts-photo-content">
              <span>ROGER HONEY</span>
              <h3>{t("contacts.photoTitle")}</h3>
              <Link to="/about/" className="contacts-photo-link">{t("contacts.moreAbout")} <span><ArrowIcon direction="up-right" /></span></Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
