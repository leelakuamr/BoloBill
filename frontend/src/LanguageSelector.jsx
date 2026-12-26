import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";
import "./LanguageSelector.css";

const languages = [
  { code: "en", name: "English" },
  { code: "te", name: "తెలుగు" },
  { code: "hi", name: "हिन्दी" },
  { code: "ta", name: "தமிழ்" },
  { code: "kn", name: "ಕನ್ನಡ" },
  { code: "ml", name: "മലയാളം" },
  { code: "mr", name: "मराठी" },
  { code: "bn", name: "বাংলা" },
  { code: "gu", name: "ગુજરાતી" },
  { code: "pa", name: "ਪੰਜਾਬੀ" },
  { code: "or", name: "ଓଡ଼ିଆ" },
];

export default function LanguageSelector({ className = "" }) {
  const { i18n } = useTranslation();

  return (
    <div className={`language-selector ${className}`}>
      <Globe size={19} />

      <select
        aria-label={i18n.t("Language")}
        value={i18n.resolvedLanguage || "en"}
        onChange={(e) =>
          i18n.changeLanguage(e.target.value)
        }
      >
        {languages.map((language) => (
          <option
            key={language.code}
            value={language.code}
          >
            {language.name}
          </option>
        ))}
      </select>
    </div>
  );
}