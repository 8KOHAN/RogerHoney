import { ArrowIcon } from "../../../shared/ui/ArrowIcon";
import "./TeamPage.css";
import { Link } from "react-router-dom";
import { PageCover } from "../../../shared/ui/PageCover";

const people = [
  {
    initials: "RH",
    name: "Команда ROGER HONEY",
    role: "ПАСІКА",
    description: "Невелика команда, у якій важливі уважність, відповідальність і постійне навчання.",
  },
  {
    initials: "01",
    name: "Пасічник",
    role: "ДОГЛЯД ЗА БДЖОЛАМИ",
    description: "Спостерігає за станом сімей, планує сезонні роботи та дбає про умови утримання.",
  },
];

export function TeamPage() {
  return (
    <>
      <PageCover
        className="beekeeper-cover"
        number="03.2 / OUR PEOPLE"
        title={<>Люди за</>}
        emphasis="пасікою."
        description="Робота пасіки — це щоденна увага, відповідальність та бажання вчитися."
      />
      <section className="team-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / КОМАНДА</div>
              <h2>Наша маленька<br /><em>команда.</em></h2>
            </div>
            <p>У команді {people.length} учасники.</p>
          </div>
          <div className="people-list">
            {
              people.map((person) => (
                <article className="person-row reveal" key={person.initials}>
                  <span>{person.initials}</span>
                  <div>
                    <h3>{person.name}</h3>
                    <small>{person.role}</small>
                    <p>{person.description}</p>
                  </div>
                  <b>✳</b>
                </article>
              ))
            }
          </div>
          <Link className="underlined-link" to="/management/">Про роботу пасічника <span><ArrowIcon direction="up-right" /></span></Link>
        </div>
      </section>
    </>
  );
}
