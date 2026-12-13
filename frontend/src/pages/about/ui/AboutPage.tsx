import "./AboutPage.css";
import { useTranslation } from "react-i18next";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";

const principles = [
  ["01", "about.principleCare", "about.principleCareBody"],
  ["02", "about.principleNature", "about.principleNatureBody"],
  ["03", "about.principleLearning", "about.principleLearningBody"],
  ["04", "about.principleHonesty", "about.principleHonestyBody"],
] as const;

export function AboutPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageCover
        className="about-cover"
        number={t("about.coverNumber")}
        title={t("about.coverTitle")}
        emphasis={t("about.coverEmphasis")}
        description={t("about.coverDescription")}
      />
      <section className="about-intro section-space">
        <div className="wrap about-intro-grid">
          <div className="about-intro-title reveal">
            <div className="section-label"><span>01</span> / {t("about.whoLabel")}</div>
            <h2>{t("about.introTitle")}</h2>
          </div>
          <div className="about-intro-copy reveal">
            <p className="about-lead">{t("about.lead")}</p>
            <p>{t("about.bodyOne")}</p>
            <p>{t("about.bodyTwo")}</p>
          </div>
        </div>
      </section>
      <section className="about-wide-photo">
        <div className="about-wide-overlay" />
        <div className="about-wide-content reveal">
          <span>02 / {t("about.natureLabel")}</span>
          <h2>{t("about.natureTitleStart")} <em>{t("about.natureTitleEmphasis")}</em></h2>
          <p>{t("about.natureBody")}</p>
        </div>
      </section>
      <section className="about-principles section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>03</span> / {t("about.principlesLabel")}</div>
              <h2>{t("about.principlesTitleStart")}<br /><em>{t("about.principlesTitleEmphasis")}</em></h2>
            </div>
            <p>{t("about.principlesBody")}</p>
          </div>
          <div className="principle-list">
            {
              principles.map(([number, titleKey, descriptionKey]) => (
                <article className="principle-item reveal" key={number}>
                  <span>{number}</span>
                  <div>
                    <h3>{t(titleKey)}</h3>
                    <p>{t(descriptionKey)}</p>
                  </div>
                  <b>✳</b>
                </article>
              ))
            }
          </div>
        </div>
      </section>
    </>
  );
}
