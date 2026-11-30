import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "./HistoryPage.css";
import { Link } from "react-router-dom";
import { PageCover } from "../../../shared/ui/PageCover";

const milestones = [
  ["01", "Зацікавлення", "Перші спостереження за бджолами стали початком системного навчання."],
  ["02", "Практика", "Досвід накопичувався завдяки сезонній роботі та турботі про сім'ї."],
  ["03", "Власна справа", "ROGER HONEY об'єднує пасіку, продукти та історії бджолиного світу."],
];

export function HistoryPage() {
  return (
    <>
      <PageCover
        className="about-cover"
        number="03.1 / OUR HISTORY"
        title={<>Шлях, що<br />триває</>}
        emphasis="досі."
        description="Історія пасіки складається з практики, спостережень і маленьких щоденних рішень."
      />
      <section className="timeline-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / ЕТАПИ</div>
              <h2>Крок за <em>кроком.</em></h2>
            </div>
            <p>Кожен етап додає досвіду та допомагає краще розуміти бджіл.</p>
          </div>
          <div className="timeline">
            {
              milestones.map(([number, title, description]) => (
                <article className="timeline-item reveal" key={number}>
                  <div className="timeline-year">{number}</div>
                  <div className="timeline-marker" />
                  <div className="timeline-content">
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </article>
              ))
            }
          </div>
          <Link className="underlined-link" to="/about/">Повернутися до сторінки компанії <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
