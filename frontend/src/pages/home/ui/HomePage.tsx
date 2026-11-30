import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "../../../shared/ui/SubsectionCards.css";
import "./HomePage.css";
import { Link } from "react-router-dom";

const journalItems = [
  {
    number: "01",
    meta: "СЕЗОННІСТЬ",
    category: "ВЕСНА",
    title: "Перші теплі дні на пасіці",
    description: "Після зимового спокою бджоли поступово повертаються до активного життя.",
  },
  {
    number: "02",
    meta: "СПОСТЕРЕЖЕННЯ",
    category: "БДЖОЛИ",
    title: "Життя всередині вулика",
    description: "Знайомство з організацією бджолиної сім'ї та щоденною роботою її мешканців.",
  },
  {
    number: "03",
    meta: "ПРОДУКТИ ПАСІКИ",
    category: "МЕД",
    title: "Від квітки до меду",
    description: "Нектар, стільники та уважна праця — шлях до знайомого золотого смаку.",
  },
];

export function HomePage() {
  return (
    <>
      <section className="home-hero">
        <div className="hero-background" />
        <div className="hero-overlay" />
        <div className="hero-content wrap">
          <div className="hero-overline reveal"><span className="status-dot" /> SMALL APIARY / ODESA REGION / UKRAINE</div>
          <h1 className="reveal">Там, де<br />народжується<br /><em>справжній мед.</em></h1>
          <p className="hero-description reveal">Світ бджіл, аромат квітів, тепло сонця і щоденна праця, яка перетворюється на щось по-справжньому особливе.</p>
          <div className="hero-actions reveal">
            <a href="#our-world" className="button button-honey">Відкрити наш світ <span><ArrowIcon direction="down-right" /></span></a>
            <Link to="/about/" className="hero-text-link">Історія пасіки <span><ArrowIcon direction="up-right" /></span></Link>
          </div>
        </div>
        <div className="hero-vertical">A LITTLE WORLD OF BEES</div>
        <div className="hero-bottom wrap">
          <span>МЕД · ПИЛОК · БДЖОЛИ</span>
          <a href="#our-world" className="scroll-indicator">ГОРТАЙТЕ НИЖЧЕ <span><ArrowIcon direction="down" /></span></a>
          <span>ROGER HONEY © 2026</span>
        </div>
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
      </section>
      <section className="intro-section section-space" id="our-world">
        <div className="wrap">
          <div className="section-label reveal"><span>01</span> / НАША ФІЛОСОФІЯ</div>
          <div className="intro-layout">
            <h2 className="reveal">Не просто<br />мед. Ціла<br /><em>історія природи.</em></h2>
            <div className="intro-copy reveal">
              <span className="intro-small">ROGER HONEY — ПАСІКА З ДУШЕЮ</span>
              <p className="intro-lead">За кожною баночкою меду стоїть набагато більше, ніж здається на перший погляд.</p>
              <p>Весняні обльоти, перші квіти, тисячі маленьких польотів, робота бджолиної сім'ї та уважність пасічника. Саме з таких моментів складається життя нашої пасіки.</p>
              <Link to="/about/" className="underlined-link">Більше про нас <span><ArrowIcon direction="up-right" /></span></Link>
            </div>
          </div>
          <div className="intro-bottom-line">
            <span>01 / OUR WORLD</span>
            <span>ОДЕЩИНА, УКРАЇНА</span>
          </div>
        </div>
      </section>
      <section className="apiary-film">
        <div className="apiary-film-overlay" />
        <div className="apiary-film-content wrap reveal">
          <span className="film-label">02 / ТАМ, ДЕ ВСЕ ПОЧИНАЄТЬСЯ</span>
          <h2>Тиша пасіки.<br /><em>Мільйони маленьких справ.</em></h2>
          <p>Кожна бджолина сім'я живе своїм ритмом. І кожен день на пасіці — це нова історія.</p>
          <Link to="/apiaries/" className="underlined-link">Зазирнути на пасіку <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
        <div className="film-caption">ROGER HONEY / THE LIFE OF AN APIARY</div>
      </section>
      <section className="products-section section-space">
        <div className="wrap">
          <div className="section-heading reveal">
            <div>
              <div className="section-label"><span>03</span> / БДЖОЛИНІ СКАРБИ</div>
              <h2>Більше, ніж<br /><em>солодкий смак.</em></h2>
            </div>
            <p>У світі бджіл є багато дивовижного. Мед, пилок, віск і неймовірна робота маленьких створінь.</p>
          </div>
          <div className="products-grid">
            <Link to="/products/" className="product-card product-honey reveal">
              <span className="product-index">01 / HONEY</span>
              <div className="product-card-content">
                <span>ЗОЛОТО ПАСІКИ</span>
                <h3>Мед</h3>
                <p>Сонце, квіти та праця тисяч бджіл.</p>
                <b><ArrowIcon direction="up-right" /></b>
              </div>
            </Link>
            <Link to="/products/" className="product-card product-pollen reveal">
              <span className="product-index">02 / POLLEN</span>
              <div className="product-card-content">
                <span>ЕНЕРГІЯ КВІТІВ</span>
                <h3>Пилок</h3>
                <p>Маленькі різнокольорові частинки великого світу природи.</p>
                <b><ArrowIcon direction="up-right" /></b>
              </div>
            </Link>
            <Link to="/news/" className="product-card product-bees reveal">
              <span className="product-index">03 / BEES</span>
              <div className="product-card-content">
                <span>СЕРЦЕ ПАСІКИ</span>
                <h3>Бджоли</h3>
                <p>Найдивовижніші працівниці цього світу.</p>
                <b><ArrowIcon direction="up-right" /></b>
              </div>
            </Link>
          </div>
          <p className="products-note">Продукти та їх наявність залежать від сезону. Актуальну інформацію уточнюйте перед замовленням.</p>
        </div>
      </section>
      <section className="bee-story">
        <div className="bee-story-overlay" />
        <div className="bee-story-content wrap reveal">
          <span className="film-label">04 / THE LITTLE WORKERS</span>
          <h2>Маленька бджола.<br /><em>Величезний світ.</em></h2>
          <p>Їхня праця майже непомітна. Але без неї світ навколо нас був би зовсім іншим.</p>
          <Link to="/news/" className="button button-light">Дослідити світ бджіл <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
      <section className="news-section section-space">
        <div className="wrap">
          <div className="section-heading reveal">
            <div>
              <div className="section-label"><span>05</span> / ЩОДЕННИК ПАСІКИ</div>
              <h2>Історії з<br /><em>нашого світу.</em></h2>
            </div>
            <p>Нотатки, сезонні спостереження та цікаві факти про бджіл і пасічництво.</p>
          </div>
          <div className="news-list">
            {
              journalItems.map((item) => (
                <article className="news-entry reveal" key={item.number}>
                  <span className="news-entry-number">{item.number}</span>
                  <div className="news-entry-body">
                    <div className="news-meta">
                      <time>{item.meta}</time>
                      <span>{item.category}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                  <span className="news-entry-arrow"><ArrowIcon direction="up-right" /></span>
                </article>
              ))
            }
          </div>
          <Link to="/news/" className="underlined-link">Усі нотатки <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
      <section className="home-values-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>06</span> / НАШІ ОРІЄНТИРИ</div>
              <h2>Принципи, що<br /><em>ведуть уперед.</em></h2>
            </div>
            <p>Коротко про те, що важливо у щоденній роботі пасіки.</p>
          </div>
          <div className="home-values-grid">
            <article className="home-value-card reveal">
              <span>01</span>
              <h3>Турбота</h3>
              <p>Уважне ставлення до бджіл на кожному етапі сезону.</p>
            </article>
            <article className="home-value-card reveal">
              <span>02</span>
              <h3>Сезонність</h3>
              <p>Робота відповідно до природних циклів та умов місцевості.</p>
            </article>
            <article className="home-value-card reveal">
              <span>03</span>
              <h3>Відкритість</h3>
              <p>Розповідаємо про пасіку чесно та без перебільшень.</p>
            </article>
          </div>
          <p className="home-values-count">Напрямів роботи: 3</p>
        </div>
      </section>
    </>
  );
}
