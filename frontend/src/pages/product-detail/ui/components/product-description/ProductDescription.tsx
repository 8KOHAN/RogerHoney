import { useTranslation } from "react-i18next";
import "./ProductDescription.css";

type ProductDescriptionProps = {
  description: string;
};

export function ProductDescription({ description }: ProductDescriptionProps) {
  const { t } = useTranslation();
  if (!description.trim()) return null;

  return (
    <section className="product-description-section" aria-labelledby="product-description-title">
      <div className="product-description-heading">
        <span>{t("productDetail.details")}</span>
        <h2 id="product-description-title">{t("productDetail.description")}</h2>
      </div>
      <div className="product-description-content">
        {description.split(/\n{2,}/).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
