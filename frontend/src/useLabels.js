import { useTranslation } from "react-i18next";

export function useLabels() {
  const { t, i18n } = useTranslation();
  return (key, telugu) => {
    if (!key || typeof key !== "string") return key;
    const discount = key.match(/^₹([0-9.,]+) Discount$/);
    if (discount) return "₹" + discount[1] + " " + t("Discount");
    const minimum = key.match(/^Minimum purchase ₹([0-9.,]+) required[.]$/);
    if (minimum) return t("Minimum purchase") + " ₹" + minimum[1];
    const options = { keySeparator: false, nsSeparator: false, defaultValue: key };
    if (i18n.resolvedLanguage === "te" && telugu) return telugu;
    return t(key, options);
  };
}
