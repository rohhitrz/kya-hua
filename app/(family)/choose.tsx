import { LANGS, LANGUAGES, toLang, type Lang } from "@/lib/languages";
import { unknownNames } from "@/lib/names";

export function Choose({ value, onChange }: { value: Lang; onChange: (lang: Lang) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(toLang(e.target.value))}>
      {LANGS.map((lang) => <option key={lang} value={lang}>{LANGUAGES[lang].name === LANGUAGES[lang].own ? "English" : `${LANGUAGES[lang].own} · ${LANGUAGES[lang].name}`}</option>)}
    </select>
  );
}

/** Said at setup, because otherwise her questions would go missing without a word. */
export function NameHelp({ typed, speaks }: { typed: string; speaks: Lang }) {
  const unknown = unknownNames(typed, speaks);
  if (!unknown.length) return null;
  const { name, elder } = LANGUAGES[speaks];
  return (
    <small role="status">
      The app does not know how “{unknown.join("”, “")}” is written in {name}, so it would miss questions to her. Type it in {name}
      {speaks === "en" ? " letters" : " letters too"}, like {elder}.
    </small>
  );
}
