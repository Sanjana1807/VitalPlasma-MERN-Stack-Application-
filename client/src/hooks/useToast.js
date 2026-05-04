import { useState } from "react";

const useToast = () => {
  const [toast, setToast] = useState(null);
  const showToast = (message, type = "info") => setToast({ message, type });
  const clearToast = () => setToast(null);
  return { toast, showToast, clearToast };
};

export default useToast;
