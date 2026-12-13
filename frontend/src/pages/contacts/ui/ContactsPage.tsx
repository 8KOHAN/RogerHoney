import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./ContactsPage.css";
import { Link } from "react-router-dom";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";

export function ContactsPage() {
  return (
    <>
      <PageCover
        className="contacts-cover"
        number="04 / GET IN TOUCH"
        title={<>Будьмо</>}
        emphasis="на зв'язку."
        description="Є запитання про продукцію чи життя пасіки? Будемо раді знайомству."
      />
      <section className="contacts-section section-space">
        <div className="wrap contacts-layout">
          <div className="contacts-content reveal">
            <div className="section-label"><span>01</span> / НАПИШІТЬ НАМ</div>
            <h2>Розмова<br />починається з <em>привіт.</em></h2>
            <p className="contact-intro">Ми відкриті до запитань про пасіку, бджільництво та продукти. Зв'яжіться з нами — і ми відповімо, щойно матимемо змогу.</p>
            <div className="contact-list">
              <div className="contact-row contact-row-static">
                <span>РОЗТАШУВАННЯ</span>
                <strong>Одеська область, Україна</strong>
                <b>✳</b>
              </div>
              <Link to="/products/" className="contact-row">
                <span>ПРОДУКЦІЯ</span>
                <strong>Переглянути каталог</strong>
                <b><ArrowIcon direction="up-right" /></b>
              </Link>
              <Link to="/complaint/" className="contact-row">
                <span>ЗВОРОТНИЙ ЗВ'ЯЗОК</span>
                <strong>Надіслати звернення</strong>
                <b><ArrowIcon direction="up-right" /></b>
              </Link>
            </div>
          </div>
          <aside className="contacts-photo reveal">
            <div className="contacts-photo-overlay" />
            <div className="contacts-photo-content">
              <span>ROGER HONEY</span>
              <h3>Смак літа<br />у кожній <em>краплі.</em></h3>
              <Link to="/about/" className="contacts-photo-link">Більше про нас <span><ArrowIcon direction="up-right" /></span></Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
