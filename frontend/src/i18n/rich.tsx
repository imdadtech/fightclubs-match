import { cloneElement, Fragment, isValidElement } from "react";
import type { ReactNode } from "react";
import { t } from ".";

type Part = ReactNode | ((content: string) => ReactNode);

/**
 * Phrase traduite contenant des éléments : `{nom}` insère `parts.nom`, `<b>texte</b>` passe « texte » à `parts.b`.
 * La phrase reste entière dans les dictionnaires, chaque langue place les éléments où elle veut.
 */
export function tx(text: string, parts: Record<string, Part>): ReactNode {
  return t(text)
    .split(/(<\w+>.*?<\/\w+>|\{\w+\})/)
    .map((chunk, i) => {
      const tag = /^<(\w+)>(.*)<\/\1>$/.exec(chunk);
      const name = tag?.[1] ?? /^\{(\w+)\}$/.exec(chunk)?.[1];
      if (!name || !(name in parts)) return chunk;
      const part = parts[name];
      const node = typeof part === "function" ? part(tag?.[2] ?? "") : part;
      return isValidElement(node) ? cloneElement(node, { key: i }) : <Fragment key={i}>{node}</Fragment>;
    });
}
