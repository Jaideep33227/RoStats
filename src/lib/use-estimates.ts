"use client";
import * as React from "react";

const KEY = "rostats_hideEstimates";
const EVT = "rostats-hide-estimates-changed";

/** Read/toggle the site-wide "hide estimates" preference (localStorage). */
export function useHideEstimates(): [boolean, (v: boolean) => void] {
  const [hide, setHide] = React.useState(false);

  React.useEffect(() => {
    setHide(localStorage.getItem(KEY) === "1");
    const onChange = () => setHide(localStorage.getItem(KEY) === "1");
    window.addEventListener(EVT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const set = React.useCallback((v: boolean) => {
    localStorage.setItem(KEY, v ? "1" : "0");
    window.dispatchEvent(new Event(EVT));
    setHide(v);
  }, []);

  return [hide, set];
}
