import "../../../shared/ui/SubsectionCards.css";
import "../../../shared/ui/EmptyState.css";
import "./ApiariesPage.css";
import { useEffect, useState } from "react";
import type { Apiary } from "../../../entities/apiary/model/types";
import { getApiaries } from "../../../entities/apiary/api/apiariesApi";
import { PageCover } from "../../../shared/ui/PageCover";
import { readableApiError } from "../../../shared/api/client";

const sampleApiary: Apiary = {
  id: -1,
  name: "Пасіка ROGER HONEY",
  location: "Одеська область",
  description: "Невелика пасіка для щоденних спостережень, сезонної роботи та уважного догляду за бджолиними сім'ями.",
  hive_count: 7,
  established_year: null,
};

export function ApiariesPage() {
  const [apiaries, setApiaries] = useState<Apiary[]>([sampleApiary]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getApiaries().then((items) => { if (active && items.length > 0) setApiaries(items); })
      .catch((requestError: unknown) => { if (active) setError(readableApiError(requestError)); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <PageCover
        className="apiaries-cover"
        number="06 / OUR APIARIES"
        title={<>Світ, де</>}
        emphasis="живуть бджоли."
        description="Кожна пасіка має власні умови, сезонні особливості та щоденну історію."
      />
      <section className="catalog-section section-space">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="section-label"><span>01</span> / НАШІ ЛОКАЦІЇ</div>
              <h2>Місце для<br /><em>важливої роботи.</em></h2>
            </div>
            <p>Інформація про наші пасіки та щоденну роботу.</p>
          </div>
          {
            error && (
              <p className="form-error" role="status">Показано базову інформацію. {error}</p>
            )
          }
          <div className="apiary-grid">
            {
              apiaries.map((apiary, index) => (
                <article className="apiary-card reveal" key={apiary.id}>
                  <span className="apiary-card-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="apiary-card-label">ROGER HONEY / APIARY</span>
                  <h3>{apiary.name}</h3>
                  <p className="apiary-location">{apiary.location}</p>
                  <p>{apiary.description}</p>
                  <div className="apiary-card-meta">
                    <span>{apiary.hive_count} вуликів</span>
                    {
                      apiary.established_year && (
                        <span>З {apiary.established_year} року</span>
                      )
                    }
                  </div>
                </article>
              ))
            }
          </div>
        </div>
      </section>
    </>
  );
}
