import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "../../../shared/ui/SubsectionCards.css";
import "./AboutPage.css";
import { Link } from "react-router-dom";
import { PageCover } from "../../../shared/ui/PageCover";

const principles = [
  ["01", "Турбота про бджіл", "Добробут сімей — основа відповідального бджільництва."],
  ["02", "Повага до природних циклів", "Сезонність, погода та цвітіння мають значення."],
  ["03", "Постійне навчання", "Кожен рік приносить новий досвід і нові висновки."],
  ["04", "Чесність", "Розповідаємо про пасіку без перебільшень та вигаданих історій."],
];

export function AboutPage() {
  return (
    <>
      <PageCover
        className="about-cover"
        number="03 / OUR STORY"
        title={<>Історія,<br />створена</>}
        emphasis="природою."
        description="Маленька пасіка на Одещині. Любов до бджіл, постійне навчання та бажання робити свою справу добре."
      />
      <section className="about-intro section-space">
        <div className="wrap about-intro-grid">
          <div className="about-intro-title reveal">
            <div className="section-label"><span>01</span> / ХТО МИ</div>
            <h2>Ближче<br />до природи.<br /><em>Ближче до життя.</em></h2>
          </div>
          <div className="about-intro-copy reveal">
            <p className="about-lead">ROGER HONEY — це історія невеликої пасіки, де кожен сезон приносить нові знання та досвід.</p>
            <p>Бджільництво вимагає уваги до деталей: від першого весняного обльоту до підготовки сімей до зими. Тут важливі погода, рослини, здоров'я бджіл і досвід пасічника.</p>
            <p>Ми хочемо показувати цей світ таким, яким він є: красивим, складним, захопливим і справжнім.</p>
          </div>
        </div>
      </section>
      <section className="about-wide-photo">
        <div className="about-wide-overlay" />
        <div className="about-wide-content reveal">
          <span>02 / THE NATURE</span>
          <h2>Усе починається<br />з маленької <em>квітки.</em></h2>
          <p>Квіти, нектар, пилок і бджоли. Природа створила неймовірну систему, частиною якої ми маємо честь бути.</p>
        </div>
      </section>
      <section className="about-principles section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>03</span> / НАШІ ПРИНЦИПИ</div>
              <h2>Не гучні слова.<br /><em>Реальні справи.</em></h2>
            </div>
            <p>Те, як ми ставимося до бджіл, визначає кожен наш крок на пасіці.</p>
          </div>
          <div className="principle-list">
            {
              principles.map(([number, title, description]) => (
                <article className="principle-item reveal" key={number}>
                  <span>{number}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                  <b>✳</b>
                </article>
              ))
            }
          </div>
        </div>
      </section>
      <section className="subsection-links section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>04</span> / ДІЗНАТИСЯ БІЛЬШЕ</div>
              <h2>Ближче до<br /><em>ROGER HONEY.</em></h2>
            </div>
            <p>Окремі сторінки про шлях компанії та людей, які працюють на пасіці.</p>
          </div>
          <div className="subsection-grid">
            <Link className="subsection-card reveal" to="/about/history/">
              <span>01</span>
              <h3>Історія компанії</h3>
              <p>Як формується досвід і розвивається пасіка.</p>
              <b>Відкрити сторінку <ArrowIcon direction="up-right" /></b>
            </Link>
            <Link className="subsection-card reveal" to="/about/team/">
              <span>02</span>
              <h3>Наша команда</h3>
              <p>Люди, які щодня дбають про пасіку.</p>
              <b>Відкрити сторінку <ArrowIcon direction="up-right" /></b>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
