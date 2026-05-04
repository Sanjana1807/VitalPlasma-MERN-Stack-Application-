import { createContext, useContext, useState } from "react";

const UIContext = createContext();

export const UIProvider = ({ children }) => {
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  };

  return <UIContext.Provider value={{ toast, showToast }}>{children}</UIContext.Provider>;
};

export const useUI = () => useContext(UIContext);
