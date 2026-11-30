import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "./ManagementPage.css";
import { Link } from "react-router-dom";
import { PageCover } from "../../../shared/ui/PageCover";

export function ManagementPage() {
  return (
    <>
      <PageCover
        className="beekeeper-cover"
        number="08 / THE BEEKEEPER"
        title={<>Робота, що</>}
        emphasis="має значення."
        description="Пасічництво — це щоденна увага, вчасні рішення та готовність вчитися в природи."
      />
      <section className="team-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / ЩОДЕННА ПРАЦЯ</div>
              <h2>Уважність у<br /><em>кожній деталі.</em></h2>
            </div>
            <p>Добробут бджолиної сім'ї починається зі спостережень та відповідального догляду.</p>
          </div>
          <div className="people-list">
            <article className="person-row reveal">
              <span>01</span>
              <div>
                <h3>Спостереження за сім'ями</h3>
                <small>ДОГЛЯД ЗА БДЖОЛАМИ</small>
                <p>Оцінюємо розвиток сімей, наявність корму та загальний стан пасіки.</p>
              </div>
              <b>✳</b>
            </article>
            <article className="person-row reveal">
              <span>02</span>
              <div>
                <h3>Сезонне планування</h3>
                <small>РОБОТА З ПРИРОДОЮ</small>
                <p>Плануємо роботи відповідно до погоди, цвітіння медоносів та потреб бджіл.</p>
              </div>
              <b>✳</b>
            </article>
            <article className="person-row reveal">
              <span>03</span>
              <div>
                <h3>Навчання та відповідальність</h3>
                <small>ПОСТІЙНИЙ РОЗВИТОК</small>
                <p>Кожен сезон дає новий досвід і допомагає працювати уважніше.</p>
              </div>
              <b>✳</b>
            </article>
          </div>
          <Link to="/about/team/" className="underlined-link">Наша команда <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
