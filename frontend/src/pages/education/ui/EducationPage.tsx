import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "./EducationPage.css";
import "../../../shared/ui/SubsectionCards.css";
import { Link } from "react-router-dom";
import { PageCover } from "../../../shared/ui/PageCover";

const topics = [
  ["01", "Біологія бджіл", "Ролі робочих бджіл, матки та трутнів у житті сім'ї."],
  ["02", "Медоносні рослини", "Чому періоди цвітіння впливають на роботу пасіки."],
  ["03", "Продукти бджільництва", "Мед, віск, пилок та інші продукти пасіки."],
];

export function EducationPage() {
  return (
    <>
      <PageCover
        className="news-cover"
        number="02 / LEARN ABOUT BEES"
        title={<>Світ, який варто</>}
        emphasis="пізнати."
        description="Трохи більше про бджіл, медоносні рослини та продукти пасіки."
      />
      <section className="education-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / КОРИСНІ МАТЕРІАЛИ</div>
              <h2>Знання про<br /><em>бджолиний світ.</em></h2>
            </div>
            <p>Бджільництво починається з цікавості та уважного ставлення до природи.</p>
          </div>
          <div className="education-grid">
            {
              topics.map(([number, title, description]) => (
                <article className="education-card reveal" key={number}>
                  <span>{number}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <b>ROGER HONEY / KNOWLEDGE</b>
                </article>
              ))
            }
          </div>
          <Link className="underlined-link" to="/news/">Повернутися до щоденника <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
