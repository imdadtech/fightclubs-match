import { useEffect, useId, useState } from "react";
import type { ComponentProps } from "react";
import TextField from "./TextField";

interface AddressResponse {
  features?: { properties: { label: string } }[];
}

/** Champ « Lieu » : propose des adresses complètes (Géoplateforme, data.gouv.fr) pendant la saisie ; le texte libre reste accepté. */
function PlaceField({ value, ...props }: ComponentProps<typeof TextField>) {
  const listId = useId();
  const [options, setOptions] = useState<string[]>([]);
  const query = String(value ?? "").trim();

  useEffect(() => {
    if (query.length < 3) {
      setOptions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`https://data.geopf.fr/geocodage/search/?q=${encodeURIComponent(query)}&limit=6&autocomplete=1`, { signal: controller.signal })
        .then((r) => (r.ok ? (r.json() as Promise<AddressResponse>) : {}))
        .then((res: AddressResponse) => setOptions([...new Set((res.features ?? []).map((f) => f.properties.label))]))
        .catch(() => setOptions([]));
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <>
      <TextField {...props} value={value} list={listId} autoComplete="off" />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </>
  );
}

export default PlaceField;
