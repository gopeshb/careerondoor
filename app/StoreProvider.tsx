"use client"; 
import { useEffect } from "react";
import { Provider } from "react-redux";
import { startSessionPersistence, store } from "../redux/store";
import TokenWatcher from "./TokenWatcher";

export default function StoreProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    startSessionPersistence();
  }, []);

  return (
    <Provider store={store}>
      <TokenWatcher />
      {children}
    </Provider>
  );
}
