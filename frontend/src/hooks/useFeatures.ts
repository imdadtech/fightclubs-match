import { useEffect, useState } from "react";
import { getFeatures } from "../lib/features";
import type { Features } from "../lib/features";

/** Feature flags ; `undefined` le temps de les charger. */
export function useFeatures() {
  const [features, setFeatures] = useState<Features>();
  useEffect(() => {
    let current = true;
    void getFeatures().then((value) => current && setFeatures(value));
    return () => {
      current = false;
    };
  }, []);
  return features;
}
