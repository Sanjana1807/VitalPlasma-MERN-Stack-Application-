import Spinner from "./Spinner";

const LoadingState = ({ label = "Loading..." }) => (
  <div className="flex items-center justify-center py-20">
    <Spinner label={label} />
  </div>
);

export default LoadingState;
