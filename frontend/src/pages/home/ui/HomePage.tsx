import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { useTranslation } from "react-i18next";
import "../../../shared/ui/cards/SubsectionCards.css";
import "./HomePage.css";
import { Link } from "react-router-dom";

export function HomePage() {
  const { t } = useTranslation();
  return (
    <>
      <section className="home-hero">
        <div className="hero-background" />
        <div className="hero-overlay" />
        <div className="hero-content wrap">
          <div className="hero-overline reveal"><span className="status-dot" /> {t("home.overline")}</div>
          <h1 className="reveal">{t("home.heroTitleStart")}<br />{t("home.heroTitleMiddle")}<br /><em>{t("home.heroTitleEmphasis")}</em></h1>
          <p className="hero-description reveal">{t("home.heroDescription")}</p>
          <div className="hero-actions reveal">
            <a href="#our-world" className="button button-honey">{t("home.openWorld")} <span><ArrowIcon direction="down-right" /></span></a>
            <Link to="/about/" className="hero-text-link">{t("home.ourApiary")} <span><ArrowIcon direction="up-right" /></span></Link>
          </div>
        </div>
        <div className="hero-vertical">{t("home.heroSide")}</div>
        <div className="hero-bottom wrap">
          <span>{t("home.heroTags")}</span>
          <a href="#our-world" className="scroll-indicator">{t("home.scroll")} <span><ArrowIcon direction="down" /></span></a>
          <span>{t("home.copyright", { year: new Date().getFullYear() })}</span>
        </div>
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
      </section>
      <section className="intro-section section-space" id="our-world">
        <div className="wrap">
          <div className="section-label reveal"><span>01</span> / {t("home.philosophyLabel")}</div>
          <div className="intro-layout">
            <h2 className="reveal">{t("home.philosophyTitleStart")}<br />{t("home.philosophyTitleMiddle")}<br /><em>{t("home.philosophyTitleEmphasis")}</em></h2>
            <div className="intro-copy reveal">
              <span className="intro-small">{t("home.brandLine")}</span>
              <p className="intro-lead">{t("home.philosophyLead")}</p>
              <p>{t("home.philosophyBody")}</p>
              <Link to="/about/" className="underlined-link">{t("home.moreAbout")} <span><ArrowIcon direction="up-right" /></span></Link>
            </div>
          </div>
          <div className="intro-bottom-line">
            <span>01 / {t("home.worldLabel")}</span>
            <span>{t("home.region")}</span>
          </div>
        </div>
      </section>
      <section className="apiary-film">
        <div className="apiary-film-overlay" />
        <div className="apiary-film-content wrap reveal">
          <span className="film-label">02 / {t("home.filmLabel")}</span>
          <h2>{t("home.filmTitleStart")}<br /><em>{t("home.filmTitleEmphasis")}</em></h2>
          <p>{t("home.filmBody")}</p>
          <Link to="/about/" className="underlined-link">{t("home.moreAboutApiary")} <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
        <div className="film-caption">{t("home.filmCaption")}</div>
      </section>
      <section className="products-section section-space">
        <div className="wrap">
          <div className="section-heading reveal">
            <div>
              <div className="section-label"><span>03</span> / {t("home.treasuresLabel")}</div>
              <h2>{t("home.treasuresTitleStart")}<br /><em>{t("home.treasuresTitleEmphasis")}</em></h2>
            </div>
            <p>{t("home.treasuresBody")}</p>
          </div>
          <div className="products-grid">
            <Link to="/products/" className="product-card product-honey reveal">
              <span className="product-index">01 / {t("home.honeyIndex")}</span>
              <div className="product-card-content">
                <span>{t("home.honeyLabel")}</span>
                <h3>{t("home.honey")}</h3>
                <p>{t("home.honeyBody")}</p>
                <b><ArrowIcon direction="up-right" /></b>
              </div>
            </Link>
            <Link to="/products/" className="product-card product-pollen reveal">
              <span className="product-index">02 / {t("home.pollenIndex")}</span>
              <div className="product-card-content">
                <span>{t("home.pollenLabel")}</span>
                <h3>{t("home.pollen")}</h3>
                <p>{t("home.pollenBody")}</p>
                <b><ArrowIcon direction="up-right" /></b>
              </div>
            </Link>
            <Link to="/about/" className="product-card product-bees reveal">
              <span className="product-index">03 / {t("home.beesIndex")}</span>
              <div className="product-card-content">
                <span>{t("home.beesLabel")}</span>
                <h3>{t("home.bees")}</h3>
                <p>{t("home.beesBody")}</p>
                <b><ArrowIcon direction="up-right" /></b>
              </div>
            </Link>
          </div>
          <p className="products-note">{t("home.seasonNote")}</p>
        </div>
      </section>
      <section className="bee-story">
        <div className="bee-story-overlay" />
        <div className="bee-story-content wrap reveal">
          <span className="film-label">04 / {t("home.beeStoryLabel")}</span>
          <h2>{t("home.beeStoryTitleStart")}<br /><em>{t("home.beeStoryTitleEmphasis")}</em></h2>
          <p>{t("home.beeStoryBody")}</p>
          <Link to="/about/" className="button button-light">{t("home.learnMore")} <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
      <section className="home-values-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>05</span> / {t("home.valuesLabel")}</div>
              <h2>{t("home.valuesTitleStart")}<br /><em>{t("home.valuesTitleEmphasis")}</em></h2>
            </div>
            <p>{t("home.valuesBody")}</p>
          </div>
          <div className="home-values-grid">
            <article className="home-value-card reveal">
              <span>01</span>
              <h3>{t("home.care")}</h3>
              <p>{t("home.careBody")}</p>
            </article>
            <article className="home-value-card reveal">
              <span>02</span>
              <h3>{t("home.seasonality")}</h3>
              <p>{t("home.seasonalityBody")}</p>
            </article>
            <article className="home-value-card reveal">
              <span>03</span>
              <h3>{t("home.openness")}</h3>
              <p>{t("home.opennessBody")}</p>
            </article>
          </div>
          <p className="home-values-count">{t("home.valuesCount", { count: 3 })}</p>
        </div>
      </section>
    </>
  );
}
