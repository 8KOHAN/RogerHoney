import type { MouseEvent as ReactMouseEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import { HomeProductCarousel } from "./HomeProductCarousel";
import "./HomePage.css";

export function HomePage() {
  const { t } = useTranslation();

  const handleScrollToCatalog = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const catalogSection = document.getElementById("products-preview");
    if (!catalogSection) return;

    event.preventDefault();

    const sectionTop = window.scrollY + catalogSection.getBoundingClientRect().top;
    const sectionPaddingTop = Number.parseFloat(window.getComputedStyle(catalogSection).paddingTop) || 0;
    const headerHeight = Number.parseFloat(
      window.getComputedStyle(document.documentElement).getPropertyValue("--header-height"),
    ) || 96;
    const contentTopGap = 24;
    const destination = sectionTop + sectionPaddingTop - headerHeight - contentTopGap;
    const maxScrollTop = document.documentElement.scrollHeight - window.innerHeight;
    const scrollTop = Math.max(0, Math.min(destination, maxScrollTop));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (window.location.hash !== "#products-preview") {
      window.history.pushState(window.history.state, "", "#products-preview");
    }

    window.scrollTo({ top: scrollTop, behavior: reduceMotion ? "auto" : "smooth" });
  };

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
            <Link to="/products/" className="button button-honey">{t("common.viewCatalog")} <span><ArrowIcon direction="up-right" /></span></Link>
          </div>
        </div>
        <div className="hero-vertical">{t("home.heroSide")}</div>
        <div className="hero-bottom wrap">
          <span>{t("home.heroTags")}</span>
          <a href="#products-preview" onClick={handleScrollToCatalog} className="scroll-indicator">{t("home.scroll")} <span><ArrowIcon direction="down" /></span></a>
          <span>{t("home.copyright", { year: new Date().getFullYear() })}</span>
        </div>
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
      </section>

      <HomeProductCarousel />

      <section className="intro-section section-space" id="our-world">
        <div className="wrap">
          <div className="section-label reveal"><span>02</span> / {t("home.philosophyLabel")}</div>
          <div className="intro-layout">
            <h2 className="reveal">{t("home.philosophyTitleStart")}<br />{t("home.philosophyTitleMiddle")}<br /><em>{t("home.philosophyTitleEmphasis")}</em></h2>
            <div className="intro-copy reveal">
              <span className="intro-small">{t("home.brandLine")}</span>
              <p className="intro-lead">{t("home.philosophyLead")}</p>
              <p>{t("home.philosophyBody")}</p>
            </div>
          </div>
          <div className="intro-bottom-line">
            <span>02 / {t("home.worldLabel")}</span>
            <span>{t("home.region")}</span>
          </div>
        </div>
      </section>

      <section className="apiary-film">
        <div className="apiary-film-overlay" />
        <div className="apiary-film-content wrap reveal">
          <span className="film-label">03 / {t("home.filmLabel")}</span>
          <h2>{t("home.filmTitleStart")}<br /><em>{t("home.filmTitleEmphasis")}</em></h2>
          <p>{t("home.filmBody")}</p>
        </div>
        <div className="film-caption">{t("home.filmCaption")}</div>
      </section>

      <section className="products-section section-space" id="apiary-products">
        <div className="wrap">
          <div className="section-heading reveal">
            <div>
              <div className="section-label"><span>04</span> / {t("home.treasuresLabel")}</div>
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
            <Link to="/products/" className="product-card product-bees reveal">
              <span className="product-index">03 / {t("home.beesIndex")}</span>
              <div className="product-card-content">
                <span>{t("home.beesLabel")}</span>
                <h3>{t("home.bees")}</h3>
                <p>{t("home.beesBody")}</p>
                <b><ArrowIcon direction="up-right" /></b>
              </div>
            </Link>
          </div>
          <div className="products-section-footer">
            <p className="products-note">{t("home.seasonNote")}</p>
            <Link to="/products/" className="button button-honey">{t("common.viewCatalog")} <span><ArrowIcon direction="up-right" /></span></Link>
          </div>
        </div>
      </section>

      <section className="bee-story">
        <div className="bee-story-overlay" />
        <div className="bee-story-content wrap reveal">
          <span className="film-label">05 / {t("home.beeStoryLabel")}</span>
          <h2>{t("home.beeStoryTitleStart")}<br /><em>{t("home.beeStoryTitleEmphasis")}</em></h2>
          <p>{t("home.beeStoryBody")}</p>
          <Link to="/products/" className="button button-light">{t("common.viewCatalog")} <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
