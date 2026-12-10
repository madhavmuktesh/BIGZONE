import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../services/api.js";
import Breadcrumbs from "../components/ui/Breadcrumbs.jsx";
import LoadingScreen from "../components/LoadingScreen.jsx";
import { INDIAN_STATES, pickAddressPayload } from "./addressData.js";
import "../styles/account.css";

const EMPTY = {
  country: "India",
  fullName: "",
  mobile: "",
  pincode: "",
  house: "",
  area: "",
  city: "",
  state: "",
  location: "",
  makeDefault: false,
};

const REQUIRED = {
  fullName: "Enter the recipient's full name.",
  house: "Enter a house, flat or building.",
  area: "Enter the area, street or village.",
  city: "Enter the city.",
  state: "Select a state.",
  country: "Enter the country.",
};

const validate = (form) => {
  const errors = {};
  Object.entries(REQUIRED).forEach(([field, message]) => {
    if (!String(form[field]).trim()) errors[field] = message;
  });
  if (!form.mobile) errors.mobile = "Enter a mobile number.";
  else if (!/^\d{10}$/.test(form.mobile)) errors.mobile = "Mobile number must be exactly 10 digits.";
  if (!form.pincode) errors.pincode = "Enter a pincode.";
  else if (!/^\d{6}$/.test(form.pincode)) errors.pincode = "Pincode must be exactly 6 digits.";
  return errors;
};

const DIGIT_LIMITS = { mobile: 10, pincode: 6 };

const previewLines = (form) =>
  [
    [form.house, form.area].map((part) => part.trim()).filter(Boolean).join(", "),
    form.location.trim(),
    [form.city, form.state].map((part) => part.trim()).filter(Boolean).join(", "),
    form.pincode ? `PIN ${form.pincode}` : "",
    form.country.trim(),
  ].filter(Boolean);

const DeliveryLabel = ({ form }) => {
  const name = form.fullName.trim();
  const lines = previewLines(form);
  const touched = Boolean(
    name || form.mobile || form.house.trim() || form.area.trim() || form.city.trim() || form.state || form.pincode || form.location.trim()
  );

  return (
    <section className="card addr-label" aria-labelledby="label-title" aria-live="polite">
      <div className="addr-label-head">
        <h2 id="label-title" className="acc-title acc-title-flush">
          Delivery label
        </h2>
        {form.makeDefault && (
          <span className="badge badge-primary">
            <i className="fas fa-check" aria-hidden="true" /> Default
          </span>
        )}
      </div>
      <div className={`addr-label-sheet ${touched ? "" : "is-empty"}`}>
        <span className="addr-label-tag">
          <i className="fas fa-box" aria-hidden="true" /> Deliver to
        </span>
        {touched ? (
          <div className="addr-label-body">
            {name && <strong className="addr-label-name">{name}</strong>}
            {lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
            {form.mobile && (
              <div className="addr-label-phone">
                <i className="fas fa-phone" aria-hidden="true" /> {form.mobile}
              </div>
            )}
          </div>
        ) : (
          <p className="muted">Your label builds up here as you fill in the form.</p>
        )}
      </div>
    </section>
  );
};

const AddAddressPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [lockDefault, setLockDefault] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(isEdit);
    setLoadError("");
    const request = isEdit ? apiRequest(`/addresses/${id}`) : apiRequest("/addresses");
    request
      .then((data) => {
        if (!active) return;
        if (isEdit) {
          setForm({ ...EMPTY, ...pickAddressPayload(data.address) });
          setLockDefault(Boolean(data.address.makeDefault));
        } else {
          const none = (data.addresses || []).length === 0;
          setLockDefault(none);
          if (none) setForm((prev) => ({ ...prev, makeDefault: true }));
        }
      })
      .catch((err) => {
        if (active && isEdit) setLoadError(err.message || "Could not load this address.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, reloadKey]);

  const handleChange = (event) => {
    const { name, type, checked } = event.target;
    let { value } = event.target;
    if (DIGIT_LIMITS[name]) value = value.replace(/\D/g, "").slice(0, DIGIT_LIMITS[name]);
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setFormError("");
  };

  const redirectTarget = () => {
    const stored = sessionStorage.getItem("redirectAfterAddress");
    sessionStorage.removeItem("redirectAfterAddress");
    return location.state?.from || stored || "/address";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = validate(form);
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSaving(true);
    setFormError("");
    const payload = pickAddressPayload(
      Object.fromEntries(Object.entries(form).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value]))
    );
    try {
      await apiRequest(isEdit ? `/addresses/${id}` : "/addresses", {
        method: isEdit ? "PATCH" : "POST",
        body: payload,
      });
      toast.success(isEdit ? "Address updated" : "Address saved");
      navigate(redirectTarget(), { replace: true, state: location.state?.fromState });
    } catch (err) {
      setFormError(err.message || "Could not save the address.");
      setSaving(false);
    }
  };

  const field = (name, label, inputProps = {}, span = false) => (
    <div className={`field ${span ? "span-2" : ""}`}>
      <label className="label" htmlFor={name}>
        {label} {name !== "location" && <span className="req" aria-hidden="true">*</span>}
      </label>
      <input
        id={name}
        name={name}
        className={`input ${errors[name] ? "is-invalid" : ""}`}
        value={form[name]}
        onChange={handleChange}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...inputProps}
      />
      {errors[name] && (
        <span id={`${name}-error`} className="field-error" role="alert">
          {errors[name]}
        </span>
      )}
    </div>
  );

  const crumbs = [
    { label: "Home", to: "/" },
    { label: "Addresses", to: "/address" },
    { label: isEdit ? "Edit address" : "Add address" },
  ];

  if (loading) return <main className="page"><LoadingScreen message="Loading address" /></main>;

  if (loadError) {
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <div className="alert alert-error" role="alert">
            <span className="grow">{loadError}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReloadKey((key) => key + 1)}>
              Retry
            </button>
            <Link to="/address" className="btn btn-ghost btn-sm">
              Back
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs items={crumbs} />
        <div className="page-header">
          <div>
            <h1>{isEdit ? "Edit address" : "Add a new address"}</h1>
            <p>Provide where we should deliver your orders.</p>
          </div>
        </div>

        <div className="addr-layout">
          <form className="card acc-card acc-form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="alert alert-error" role="alert">
                <i className="fas fa-circle-exclamation" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="form-grid">
              {field("fullName", "Full name", { autoComplete: "name" })}
              {field("mobile", "Mobile number", {
                type: "tel",
                inputMode: "numeric",
                autoComplete: "tel-national",
                placeholder: "10-digit number",
              })}
              {field("country", "Country", { autoComplete: "country-name" })}
              {field("pincode", "Pincode", {
                inputMode: "numeric",
                autoComplete: "postal-code",
                placeholder: "6-digit pincode",
              })}
              {field("house", "Flat, house no., building", { autoComplete: "address-line1" })}
              {field("area", "Area, street, village", { autoComplete: "address-line2" })}
              {field("city", "Town / city", { autoComplete: "address-level2" })}

              <div className="field">
                <label className="label" htmlFor="state">
                  State <span className="req" aria-hidden="true">*</span>
                </label>
                <select
                  id="state"
                  name="state"
                  className={`select ${errors.state ? "is-invalid" : ""}`}
                  value={form.state}
                  onChange={handleChange}
                  autoComplete="address-level1"
                  aria-invalid={Boolean(errors.state)}
                  aria-describedby={errors.state ? "state-error" : undefined}
                >
                  <option value="">Select a state</option>
                  {INDIAN_STATES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                {errors.state && (
                  <span id="state-error" className="field-error" role="alert">
                    {errors.state}
                  </span>
                )}
              </div>

              {field("location", "Landmark (optional)", { placeholder: "Near a well-known place" }, true)}
            </div>

            <label className="check">
              <input
                type="checkbox"
                name="makeDefault"
                checked={form.makeDefault}
                onChange={handleChange}
                disabled={lockDefault}
              />
              Make this my default address
            </label>

            <div className="acc-actions">
              <Link to={location.state?.from || "/address"} className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner" aria-hidden="true" /> : null}
                {saving ? "Saving" : isEdit ? "Save changes" : "Save address"}
              </button>
            </div>
          </form>
          <aside className="addr-side">
            <DeliveryLabel form={form} />
          </aside>
        </div>
      </div>
    </main>
  );
};

export default AddAddressPage;
