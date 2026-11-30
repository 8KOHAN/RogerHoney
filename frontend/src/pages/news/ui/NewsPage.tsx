import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "../../../shared/ui/SubsectionCards.css";
import "./NewsPage.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { Article } from "../../../entities/article/model/types";
import { getArticles } from "../../../entities/article/api/articlesApi";
import { PageCover } from "../../../shared/ui/PageCover";
import { readableApiError } from "../../../shared/api/client";

const sampleArticles: Article[] = [
  {
    id: -1,
    slug: "first-warm-days",
    title: "Перші теплі дні на пасіці",
    excerpt:
      "Після зимового спокою починається новий природний цикл. Бджоли поступово повертаються до активного життя.",
    content: "",
  },
  {
    id: -2,
    slug: "life-inside-the-hive",
    title: "Життя всередині вулика",
    excerpt:
      "Як організована бджолина сім'я, чим займаються робочі бджоли та чому кожна з них важлива.",
    content: "",
  },
  {
    id: -3,
    slug: "from-flower-to-honey",
    title: "Від квітки до меду",
    excerpt:
      "Нектар, бджоли, стільники та щоденна робота пасічника — історія знайомого золотого продукту.",
    content: "",
  },
];

export function NewsPage() {
  const [articles, setArticles] = useState<Article[]>(sampleArticles);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getArticles().then((items) => { if (active && items.length > 0) setArticles(items); })
      .catch((requestError: unknown) => { if (active) setError(readableApiError(requestError)); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <PageCover
        className="news-cover"
        number="01 / THE APIARY JOURNAL"
        title={<>Історії з</>}
        emphasis="пасіки."
        description="Сезон за сезоном. День за днем. Маленькі історії великого світу бджіл."
      />
      <section className="news-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / ОСТАННІ НОТАТКИ</div>
              <h2>Що нового<br /><em>у бджолиному світі?</em></h2>
            </div>
            <p>Тут з'являються спостереження, сезонні події, фотографії та історії з нашої пасіки.</p>
          </div>
          {
            error && (
              <p className="form-error" role="status">Показано вступні матеріали. {error}</p>
            )
          }
          <div className="news-list">
            {
              articles.map((article, index) => (
                <article className="news-entry reveal" key={article.id}>
                  <span className="news-entry-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="news-entry-body">
                    <div className="news-meta">
                      <time>{article.id < 0 ? ["СЕЗОННІСТЬ", "СПОСТЕРЕЖЕННЯ", "ПРОДУКТИ ПАСІКИ"][index] ?? "НОТАТКА З ПАСІКИ" : "НОТАТКА З ПАСІКИ"}</time>
                      <span>{article.id < 0 ? ["ВЕСНА", "БДЖОЛИ", "МЕД"][index] ?? "БДЖОЛІВНИЦТВО" : "СТАТТЯ"}</span>
                    </div>
                    <h3>{article.title}</h3>
                    <p>{article.excerpt}</p>
                  </div>
                  <span className="news-entry-arrow"><ArrowIcon direction="up-right" /></span>
                </article>
              ))
            }
          </div>
        </div>
      </section>
      <section className="journal-image-break">
        <div className="journal-image-overlay" />
        <div className="journal-image-text reveal">
          <span>THE ART OF BEEKEEPING</span>
          <h2>Кожен сезон<br /><em>має свою історію.</em></h2>
        </div>
      </section>
      <section className="subsection-links section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>02</span> / КОРИСНІ МАТЕРІАЛИ</div>
              <h2>Дізнавайтеся<br /><em>більше про бджіл.</em></h2>
            </div>
            <p>Окрема добірка матеріалів про бджіл, медоносні рослини та продукти пасіки.</p>
          </div>
          <Link className="button button-honey" to="/news/education/">Перейти до матеріалів <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
