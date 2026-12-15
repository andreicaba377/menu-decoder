import type { Locale } from "@/i18n/locales";
import type { CuisineId } from "./types";

type L = Record<Locale, string>;

/** Menu section headings, matched against a whole line. */
export const SECTIONS: { names: string[]; t: L }[] = [
  {
    names: ["starters", "appetizers", "antipasti", "antipasto", "entrantes", "entrantes y tapas", "para picar", "entrées", "entrees", "hors d'oeuvre", "hors d'œuvre", "vorspeisen", "vorspeise", "entradas", "petiscos", "aperitive", "gustări", "gustari", "mezedes", "μεζέδες", "ορεκτικά"],
    t: { en: "Starters", ro: "Aperitive", es: "Entrantes", it: "Antipasti", fr: "Entrées", de: "Vorspeisen" },
  },
  {
    names: ["tapas", "raciones", "pinchos", "pintxos", "tapas y raciones", "medias raciones"],
    t: { en: "Tapas", ro: "Tapas", es: "Tapas", it: "Tapas", fr: "Tapas", de: "Tapas" },
  },
  {
    names: ["soups", "soup", "sopas", "sopa", "zuppe", "minestre", "zuppe e minestre", "soupes", "potages", "suppen", "suppe", "ciorbe", "supe", "ciorbe și supe", "σούπες"],
    t: { en: "Soups", ro: "Ciorbe și supe", es: "Sopas", it: "Zuppe", fr: "Soupes", de: "Suppen" },
  },
  {
    names: ["salads", "ensaladas", "insalate", "insalatone", "salades", "salate", "saladas", "σαλάτες"],
    t: { en: "Salads", ro: "Salate", es: "Ensaladas", it: "Insalate", fr: "Salades", de: "Salate" },
  },
  {
    names: ["primi", "primi piatti", "primeros", "primeros platos", "pasta", "pasta e risotti", "arroces", "arroces y pastas", "pâtes", "nudeln"],
    t: { en: "Pasta and rice", ro: "Paste și orez", es: "Pastas y arroces", it: "Primi piatti", fr: "Pâtes et riz", de: "Pasta und Reis" },
  },
  {
    names: ["pizza", "pizze", "pizzas", "le pizze"],
    t: { en: "Pizza", ro: "Pizza", es: "Pizzas", it: "Pizze", fr: "Pizzas", de: "Pizza" },
  },
  {
    names: ["mains", "main courses", "main dishes", "platos", "platos combinados", "segundos", "segundos platos", "platos principales", "principales", "secondi", "secondi piatti", "plats", "plats principaux", "hauptgerichte", "hauptspeisen", "pratos principais", "pratos", "feluri principale", "fel principal", "κυρίως πιάτα"],
    t: { en: "Mains", ro: "Feluri principale", es: "Platos principales", it: "Secondi piatti", fr: "Plats", de: "Hauptgerichte" },
  },
  {
    names: ["meat", "meats", "carnes", "carni", "carne", "viandes", "fleischgerichte", "fleisch", "preparate din carne", "carne de porco", "κρεατικά"],
    t: { en: "Meat", ro: "Preparate din carne", es: "Carnes", it: "Carni", fr: "Viandes", de: "Fleischgerichte" },
  },
  {
    names: ["fish", "seafood", "fish and seafood", "pescados", "pescados y mariscos", "mariscos", "pesce", "di pesce", "poissons", "poissons et fruits de mer", "fischgerichte", "fisch", "peixe", "peixes", "peixes e mariscos", "preparate din pește", "pește", "ψάρια", "θαλασσινά"],
    t: { en: "Fish and seafood", ro: "Pește și fructe de mare", es: "Pescados y mariscos", it: "Pesce", fr: "Poissons", de: "Fischgerichte" },
  },
  {
    names: ["sides", "side dishes", "guarniciones", "acompañamientos", "contorni", "accompagnements", "garnitures", "beilagen", "acompanhamentos", "garnituri"],
    t: { en: "Sides", ro: "Garnituri", es: "Guarniciones", it: "Contorni", fr: "Accompagnements", de: "Beilagen" },
  },
  {
    names: ["desserts", "dessert", "postres", "postre", "dolci", "i dolci", "nachspeisen", "nachtisch", "süßspeisen", "mehlspeisen", "sobremesas", "sobremesa", "deserturi", "desert", "γλυκά"],
    t: { en: "Desserts", ro: "Deserturi", es: "Postres", it: "Dolci", fr: "Desserts", de: "Nachspeisen" },
  },
  {
    names: ["drinks", "beverages", "bebidas", "bevande", "boissons", "getränke", "băuturi", "bauturi", "vinos", "vini", "vins", "weine", "vinhos", "ποτά"],
    t: { en: "Drinks", ro: "Băuturi", es: "Bebidas", it: "Bevande", fr: "Boissons", de: "Getränke" },
  },
];

/** Lines that name a dish without saying what is in it: never claim allergens for them. */
export const UNKNOWN_DISH_PHRASES = [
  "plato sorpresa", "sorpresa del chef", "sugerencia del chef", "sugerencia del dia", "plato del dia", "especial del dia", "especialidad del chef", "fuera de carta",
  "piatto del giorno", "piatto sorpresa", "specialita dello chef", "proposta dello chef", "suggerimento dello chef", "fuori menu", "consiglio dello chef",
  "plat du jour", "suggestion du chef", "suggestion du jour", "surprise du chef", "plat surprise", "selon arrivage", "selon le marche",
  "tagesgericht", "tagesempfehlung", "empfehlung des kuchenchefs", "empfehlung des hauses", "uberraschung", "tageskarte",
  "prato do dia", "sugestao do chef", "sugestao do dia", "especial do dia", "surpresa do chef",
  "dish of the day", "chef's special", "chefs special", "chef's choice", "chef's suggestion", "daily special", "surprise dish", "catch of the day",
  "preparatul zilei", "specialitatea casei", "sugestia bucatarului", "surpriza bucatarului", "meniul zilei",
  "πιάτο ημέρας",
];

/** Printed cross-contamination warnings ("may contain traces of nuts"). */
export const TRACES_PHRASES = [
  "puede contener", "contiene trazas", "trazas de", "puo contenere", "tracce di", "peut contenir", "traces de", "kann spuren", "spuren von",
  "pode conter", "vestigios de", "may contain", "traces of", "poate contine", "urme de",
];

export const CUISINES: Record<CuisineId, { cuisine: L; country: L; language: L }> = {
  es: {
    cuisine: { en: "Spanish cuisine", ro: "Bucătărie spaniolă", es: "Cocina española", it: "Cucina spagnola", fr: "Cuisine espagnole", de: "Spanische Küche" },
    country: { en: "Spain", ro: "Spania", es: "España", it: "Spagna", fr: "Espagne", de: "Spanien" },
    language: { en: "Spanish", ro: "spaniolă", es: "español", it: "spagnolo", fr: "espagnol", de: "Spanisch" },
  },
  it: {
    cuisine: { en: "Italian cuisine", ro: "Bucătărie italiană", es: "Cocina italiana", it: "Cucina italiana", fr: "Cuisine italienne", de: "Italienische Küche" },
    country: { en: "Italy", ro: "Italia", es: "Italia", it: "Italia", fr: "Italie", de: "Italien" },
    language: { en: "Italian", ro: "italiană", es: "italiano", it: "italiano", fr: "italien", de: "Italienisch" },
  },
  fr: {
    cuisine: { en: "French cuisine", ro: "Bucătărie franceză", es: "Cocina francesa", it: "Cucina francese", fr: "Cuisine française", de: "Französische Küche" },
    country: { en: "France", ro: "Franța", es: "Francia", it: "Francia", fr: "France", de: "Frankreich" },
    language: { en: "French", ro: "franceză", es: "francés", it: "francese", fr: "français", de: "Französisch" },
  },
  de: {
    cuisine: { en: "German and Austrian cuisine", ro: "Bucătărie germană și austriacă", es: "Cocina alemana y austriaca", it: "Cucina tedesca e austriaca", fr: "Cuisine allemande et autrichienne", de: "Deutsche und österreichische Küche" },
    country: { en: "Germany / Austria", ro: "Germania / Austria", es: "Alemania / Austria", it: "Germania / Austria", fr: "Allemagne / Autriche", de: "Deutschland / Österreich" },
    language: { en: "German", ro: "germană", es: "alemán", it: "tedesco", fr: "allemand", de: "Deutsch" },
  },
  pt: {
    cuisine: { en: "Portuguese cuisine", ro: "Bucătărie portugheză", es: "Cocina portuguesa", it: "Cucina portoghese", fr: "Cuisine portugaise", de: "Portugiesische Küche" },
    country: { en: "Portugal", ro: "Portugalia", es: "Portugal", it: "Portogallo", fr: "Portugal", de: "Portugal" },
    language: { en: "Portuguese", ro: "portugheză", es: "portugués", it: "portoghese", fr: "portugais", de: "Portugiesisch" },
  },
  gr: {
    cuisine: { en: "Greek cuisine", ro: "Bucătărie grecească", es: "Cocina griega", it: "Cucina greca", fr: "Cuisine grecque", de: "Griechische Küche" },
    country: { en: "Greece", ro: "Grecia", es: "Grecia", it: "Grecia", fr: "Grèce", de: "Griechenland" },
    language: { en: "Greek", ro: "greacă", es: "griego", it: "greco", fr: "grec", de: "Griechisch" },
  },
  ro: {
    cuisine: { en: "Romanian cuisine", ro: "Bucătărie românească", es: "Cocina rumana", it: "Cucina rumena", fr: "Cuisine roumaine", de: "Rumänische Küche" },
    country: { en: "Romania", ro: "România", es: "Rumanía", it: "Romania", fr: "Roumanie", de: "Rumänien" },
    language: { en: "Romanian", ro: "română", es: "rumano", it: "rumeno", fr: "roumain", de: "Rumänisch" },
  },
};
