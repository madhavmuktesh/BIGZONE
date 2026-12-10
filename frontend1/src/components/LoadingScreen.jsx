const LoadingScreen = ({ message = "Loading..." }) => (
  <div className="loading-screen" role="status" aria-live="polite">
    <span className="spinner spinner-lg" aria-hidden="true" />
    <p>{message}</p>
  </div>
);

export default LoadingScreen;
