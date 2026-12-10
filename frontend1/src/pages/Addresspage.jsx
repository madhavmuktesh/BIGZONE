import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../services/api.js";
import Breadcrumbs from "../components/ui/Breadcrumbs.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { addressLines, pickAddressPayload } from "./addressData.js";
import "../styles/account.css";

const MAX_ADDRESSES = 10;

const AddressCard = ({ address, busy, onMakeDefault, onDelete }) => (
  <article className={`card addr-card ${address.makeDefault ? "is-default" : ""}`}>
    <div className="addr-card-head">
      <span className="addr-pin" aria-hidden="true">
        <i className="fas fa-location-dot" />
      </span>
      <h3 className="addr-name">{address.fullName}</h3>
      {address.makeDefault && (
        <span className="badge badge-primary">
          <i className="fas fa-check" aria-hidden="true" /> Default
        </span>
      )}
    </div>
    <div className="addr-lines">
      {addressLines(address).map((line) => (
        <div key={line}>{line}</div>
      ))}
      <div className="addr-phone">
        <i className="fas fa-phone" aria-hidden="true" /> {address.mobile}
      </div>
    </div>
    <div className="addr-actions">
      <Link to={`/address/edit/${address._id}`} className="btn btn-secondary btn-sm">
        <i className="fas fa-pen" aria-hidden="true" /> Edit
      </Link>
      {!address.makeDefault && (
        <button type="button" className="btn btn-soft btn-sm" onClick={() => onMakeDefault(address)} disabled={busy}>
          Set as default
        </button>
      )}
      <button
        type="button"
        className="btn btn-danger-outline btn-sm"
        onClick={() => onDelete(address)}
        disabled={busy}
        aria-label={`Delete address for ${address.fullName}`}
      >
        <i className="fas fa-trash" aria-hidden="true" /> Delete
      </button>
    </div>
  </article>
);

const AddressSkeleton = () => (
  <div className="addr-list" aria-busy="true" aria-label="Loading addresses">
    {[0, 1, 2].map((key) => (
      <div key={key} className="card addr-card">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
      </div>
    ))}
  </div>
);

const AddressPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/addresses");
      setAddresses(data.addresses || []);
    } catch (err) {
      setError(err.message || "Could not load your addresses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const makeDefault = async (address) => {
    setBusyId(address._id);
    try {
      await apiRequest(`/addresses/${address._id}`, {
        method: "PATCH",
        body: pickAddressPayload(address, { makeDefault: true }),
      });
      toast.success("Default address updated");
      await loadAddresses();
    } catch (err) {
      toast.error(err.message || "Could not update the default address");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    const target = pendingDelete;
    setBusyId(target._id);
    try {
      await apiRequest(`/addresses/${target._id}`, { method: "DELETE" });
      toast.success("Address deleted");
      setPendingDelete(null);
      await loadAddresses();
    } catch (err) {
      toast.error(err.message || "Could not delete the address");
    } finally {
      setBusyId(null);
    }
  };

  const atLimit = addresses.length >= MAX_ADDRESSES;

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "My profile", to: "/profile" }, { label: "Addresses" }]} />
        <div className="page-header">
          <div>
            <h1>Your addresses</h1>
            <p>Manage where your orders are delivered.</p>
          </div>
          {!loading && !error && addresses.length > 0 && (
            <div className="page-header-actions">
              {atLimit ? (
                <span className="addr-limit">You can save up to {MAX_ADDRESSES} addresses.</span>
              ) : (
                <Link to="/addaddress" className="btn btn-primary">
                  <i className="fas fa-plus" aria-hidden="true" /> Add address
                </Link>
              )}
            </div>
          )}
        </div>

        {loading && <AddressSkeleton />}

        {!loading && error && (
          <div className="alert alert-error" role="alert">
            <span className="grow">{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadAddresses}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && addresses.length === 0 && (
          <EmptyState
            icon="fa-location-dot"
            title="No saved addresses"
            message="Add a delivery address to check out faster."
            actionLabel="Add address"
            actionTo="/addaddress"
          />
        )}

        {!loading && !error && addresses.length > 0 && (
          <div className="addr-list">
            {addresses.map((address) => (
              <AddressCard
                key={address._id}
                address={address}
                busy={busyId === address._id}
                onMakeDefault={makeDefault}
                onDelete={setPendingDelete}
              />
            ))}
            {atLimit ? (
              <div className="addr-add addr-add-limit">
                <span className="addr-add-icon" aria-hidden="true">
                  <i className="fas fa-check" />
                </span>
                <strong>Address book is full</strong>
                <span>You can save up to {MAX_ADDRESSES} addresses.</span>
              </div>
            ) : (
              <Link to="/addaddress" className="addr-add">
                <span className="addr-add-icon" aria-hidden="true">
                  <i className="fas fa-plus" />
                </span>
                <strong>Add a new address</strong>
                <span>Save another place for your orders to arrive.</span>
              </Link>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete address"
        message={pendingDelete ? `Delete the address for ${pendingDelete.fullName}? This cannot be undone.` : ""}
        confirmLabel="Delete"
        danger
        loading={Boolean(pendingDelete) && busyId === pendingDelete._id}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  );
};

export default AddressPage;
