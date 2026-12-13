import { ArrowIcon } from "../../../shared/ui/icons/ArrowIcon";
import "./ComplaintPage.css";
import { useState, type FormEvent } from "react";
import { useAuth } from "../../../features/auth/model/AuthProvider";
import { api, readableApiError } from "../../../shared/api/client";
import { PageCover } from "../../../shared/ui/page-cover/PageCover";

interface ComplaintInput {
  full_name: string;
  email: string;
  phone: string;
  topic: string;
  order_number: string;
  message: string;
}

const initialForm: ComplaintInput = {
  full_name: "",
  email: "",
  phone: "",
  topic: "product_quality",
  order_number: "",
  message: "",
};

const topics = [
  ["product_quality", "Якість продукції"],
  ["order_payment", "Замовлення та оплата"],
  ["delivery", "Доставка"],
  ["service", "Обслуговування"],
  ["website", "Робота сайту"],
  ["other", "Інше"],
];

export function ComplaintPage() {
  const { user } = useAuth();
  const [form, setForm] = useState<ComplaintInput>({
    ...initialForm,
    full_name: user?.first_name || user?.username || "",
    email: user?.email || "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof ComplaintInput, value: string) => setForm((current) => ({ ...current, [field]: value }));
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess(false);
    setSubmitting(true);
    try {
      await api.post("/complaints/", form);
      setSuccess(true);
      setForm((current) => ({ ...initialForm, full_name: current.full_name, email: current.email }));
    } catch (submitError) {
      setError(readableApiError(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageCover
        className="complaint-cover"
        number="07 / YOUR VOICE MATTERS"
        title={<>Форма</>}
        emphasis="скарги."
        description="Ми цінуємо чесний зворотний зв'язок. Розкажіть, що сталося, — кожне звернення заслуговує на увагу."
      >
        <span className="complaint-cover-mark" aria-hidden="true">RH<span>✳</span></span>
      </PageCover>
      <section className="complaint-section section-space">
        <div className="wrap complaint-layout">
          <aside className="complaint-aside reveal">
            <div className="section-label"><span>01</span> / МИ ВАС ПОЧУЄМО</div>
            <h2>Важливе<br />не можна<br /><em>ігнорувати.</em></h2>
            <p className="complaint-lead">Ваше звернення буде збережене для опрацювання командою ROGER HONEY.</p>
            <div className="complaint-steps">
              <div className="complaint-step">
                <span>01</span>
                <div>
                  <strong>Опишіть ситуацію</strong>
                  <p>Додайте тему та важливі подробиці.</p>
                </div>
              </div>
              <div className="complaint-step">
                <span>02</span>
                <div>
                  <strong>Ми отримаємо звернення</strong>
                  <p>Скарга збережеться в системі для подальшої роботи.</p>
                </div>
              </div>
              <div className="complaint-step">
                <span>03</span>
                <div>
                  <strong>Звернення буде опрацьовано</strong>
                  <p>Надайте актуальну електронну пошту для зворотного зв'язку.</p>
                </div>
              </div>
            </div>
            <div className="complaint-note">
              <span className="complaint-note-icon" aria-hidden="true">✳</span>
              <p><strong>Невелике прохання</strong><br />Не вказуйте паролі, повні дані платіжних карток або іншу конфіденційну інформацію.</p>
            </div>
          </aside>
          <div className="complaint-form-wrap reveal">
            <div className="complaint-form-heading">
              <div>
                <span className="complaint-kicker">ROGER HONEY / CUSTOMER CARE</span>
                <h2>Надіслати <em>скаргу</em></h2>
              </div>
              <span className="complaint-form-index" aria-hidden="true">RH</span>
            </div>
            {
              success && (
                <div className="complaint-success" role="status">
                  <span>✓</span>
                  <p>Скаргу успішно надіслано. Дякуємо, що допомагаєте нам ставати кращими.</p>
                </div>
              )
            }
            {
              error && (
                <div className="complaint-error-summary" role="alert">{error}</div>
              )
            }
            <form className="complaint-form" onSubmit={handleSubmit}>
              <div className="complaint-field-grid">
                <div className="complaint-field">
                  <label htmlFor="complaint-name">Ваше ім'я</label>
                  <input
                    id="complaint-name"
                    className="complaint-control"
                    value={form.full_name}
                    onChange={(event) => update("full_name", event.target.value)}
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="complaint-field">
                  <label htmlFor="complaint-email">Електронна пошта</label>
                  <input
                    id="complaint-email"
                    className="complaint-control"
                    type="email"
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="complaint-field">
                  <label htmlFor="complaint-phone">Телефон</label>
                  <input
                    id="complaint-phone"
                    className="complaint-control"
                    type="tel"
                    value={form.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    autoComplete="tel"
                    maxLength={32}
                    placeholder="+380 ..."
                  />
                </div>
                <div className="complaint-field">
                  <label htmlFor="complaint-topic">Тема скарги</label>
                  <select
                    id="complaint-topic"
                    className="complaint-control complaint-select"
                    value={form.topic}
                    onChange={(event) => update("topic", event.target.value)}
                  >
                    {
                      topics.map(([value, label]) => (
                        <option value={value} key={value}>{label}</option>
                      ))
                    }
                  </select>
                </div>
                <div className="complaint-field complaint-field-wide">
                  <label htmlFor="complaint-order">Номер замовлення (необов'язково)</label>
                  <input
                    id="complaint-order"
                    className="complaint-control"
                    value={form.order_number}
                    onChange={(event) => update("order_number", event.target.value)}
                    maxLength={64}
                    placeholder="Наприклад, RH-1024"
                  />
                  <small className="complaint-help">Допоможе швидше знайти замовлення, якщо воно є.</small>
                </div>
                <div className="complaint-field complaint-field-wide">
                  <label htmlFor="complaint-message">Опишіть, що сталося</label>
                  <textarea
                    id="complaint-message"
                    className="complaint-control complaint-textarea"
                    value={form.message}
                    onChange={(event) => update("message", event.target.value)}
                    minLength={10}
                    rows={6}
                    required
                    placeholder="Розкажіть про проблему, дату події та інші важливі деталі..."
                  />
                  <small className="complaint-help">Опишіть ситуацію якомога конкретніше.</small>
                </div>
              </div>
              <div className="complaint-form-bottom">
                <p>Поля з <span aria-hidden="true">*</span> обов'язкові для заповнення. Ми використаємо контактні дані лише для роботи зі зверненням.</p>
                <button className="button button-honey complaint-submit" type="submit" disabled={submitting}>
                  {submitting ? "Надсилання..." : "Надіслати скаргу"}
                  <span><ArrowIcon direction="up-right" /></span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
