const LoadingScreen = ({ message = "Loading..." }) => (
  <div className="bz-loading-screen" role="status" aria-live="polite">
    <span className="bz-spinner" aria-hidden="true" />
    <p>{message}</p>
  </div>
);

export default LoadingScreen;
