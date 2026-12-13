import { initializeLocale, registerLocaleMessages } from "../../shared/lib/i18n";
import ukrainianMessages from "./locales/uk";
import englishMessages from "./locales/en";

registerLocaleMessages("uk", ukrainianMessages);
registerLocaleMessages("en", englishMessages);
initializeLocale();
