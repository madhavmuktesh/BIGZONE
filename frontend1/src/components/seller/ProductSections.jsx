import { CATEGORIES } from "../../constants.js";
import FormField from "./FormField.jsx";
import ImageUploader from "./ImageUploader.jsx";
import TagsInput from "./TagsInput.jsx";

const Section = ({ number, title, description, children }) => (
  <section className="card card-pad pf-section" aria-labelledby={`pf-section-${number}`}>
    <header className="pf-section-head">
      <span className="pf-section-num" aria-hidden="true">
        {number}
      </span>
      <div>
        <h2 id={`pf-section-${number}`} className="pf-section-title">
          {title}
        </h2>
        {description && <p className="muted text-sm">{description}</p>}
      </div>
    </header>
    <div className="stack">{children}</div>
  </section>
);

const ProductSections = ({ product, errors, onChange, onBlur }) => {
  const id = (name) => `pf-${product.key}-${name}`;
  const bind = (name) => ({
    id: id(name),
    value: product[name],
    error: errors[name],
    onChange: (e) => onChange({ [name]: e.target.value }),
    onBlur: () => onBlur(name),
  });

  return (
    <>
      <Section number={1} title="Basic information" description="What buyers see first on your product page.">
        <FormField {...bind("productname")} label="Product name" required maxLength={100} placeholder="e.g. Bamboo cutlery set" />
        <FormField
          {...bind("productdescription")}
          as="textarea"
          label="Description"
          required
          maxLength={5000}
          rows={6}
          help={`${product.productdescription.trim().length}/5000 characters, at least 10`}
        />
        <div className="form-grid">
          <FormField {...bind("category")} as="select" label="Category" required>
            <option value="">Select a category</option>
            {CATEGORIES.map((category) => (
              <option key={category.name} value={category.name}>
                {category.name}
              </option>
            ))}
          </FormField>
          <FormField {...bind("subcategory")} label="Subcategory" maxLength={50} placeholder="Optional" />
        </div>
        <TagsInput id={id("tags")} tags={product.tags} onChange={(tags) => onChange({ tags })} />
      </Section>

      <Section number={2} title="Pricing and stock" description="Prices are in Indian rupees.">
        <div className="form-grid">
          <FormField
            {...bind("productprice")}
            type="number"
            inputMode="decimal"
            min="0.01"
            max="999999"
            step="0.01"
            label="Price (INR)"
            required
          />
          <FormField
            {...bind("originalPrice")}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            label="Original price (INR)"
            help="Optional. Shown struck through to display a discount."
          />
          <FormField
            {...bind("stock")}
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            label="Stock quantity"
            required
          />
        </div>
      </Section>

      <Section number={3} title="Images" description="The first image is used as the cover on product cards.">
        <ImageUploader
          id={id("images")}
          product={product}
          error={errors.images}
          onChange={onChange}
        />
      </Section>

      <Section number={4} title="Specifications" description="Optional details that help buyers compare products.">
        <div className="form-grid">
          <FormField {...bind("brand")} label="Brand" maxLength={50} />
          <FormField {...bind("model")} label="Model" maxLength={50} />
          <FormField {...bind("color")} label="Color" maxLength={30} />
          <FormField
            {...bind("weight")}
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            label="Weight (kg)"
          />
        </div>
        <div className="pf-grid-3">
          <FormField {...bind("length")} type="number" inputMode="decimal" min="0" step="any" label="Length (cm)" />
          <FormField {...bind("width")} type="number" inputMode="decimal" min="0" step="any" label="Width (cm)" />
          <FormField {...bind("height")} type="number" inputMode="decimal" min="0" step="any" label="Height (cm)" />
        </div>
        <FormField {...bind("warranty")} label="Warranty" maxLength={100} placeholder="e.g. 1 year manufacturer warranty" />
      </Section>
    </>
  );
};

export default ProductSections;
