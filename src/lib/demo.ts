import type { MenuResult } from "./schema";
import { DEMO_EN } from "./demo-en";

/** Example menu (no API call). Written in English and Romanian; other interface languages see the English one. */
export function getDemo(locale: string): MenuResult {
  return locale === "ro" ? DEMO_RO : DEMO_EN;
}

/** Romanian version of the example menu. */
const DEMO_RO: MenuResult = {
  is_menu: true,
  restaurant_name: "Trattoria da Nerbone",
  cuisine: "Trattorie toscană tradițională",
  country: "Florența, Italia",
  source_language: "Italiană",
  currency: "EUR",
  summary:
    "O trattorie clasică florentină, cu porții generoase și rețete țărănești. Meniul e construit pe ritmul italian: antipasti, primi (paste și supe), secondi (carne) și dolci. Prețurile sunt corecte pentru centrul orașului.",
  sections: [
    {
      title_original: "Antipasti",
      title_translated: "Aperitive",
      dishes: [
        {
          name_original: "Crostini di fegatini",
          name_translated: "Crostini cu pateu de ficăței",
          pronunciation: "cro-STI-ni di fe-ga-TI-ni",
          price: "€8",
          description:
            "Felii de pâine toscană prăjită, unse cu un pateu cald de ficăței de pui gătiți cu vin dulce, capere și hamsii.",
          ingredients: ["pâine toscană", "ficăței de pui", "vin Vin Santo", "capere", "hamsii", "unt"],
          allergens: ["gluten", "fish", "milk", "sulphites"],
          custom_allergens: [],
          dietary: { vegetarian: false, vegan: false, gluten_free: false },
          spice: "none",
          local_favorite: true,
          local_note: "Aperitivul toscan prin excelență – se servește la aproape orice masă de familie.",
        },
        {
          name_original: "Panzanella",
          name_translated: "Salată de pâine cu roșii",
          pronunciation: "pan-dza-NEL-la",
          price: "€9",
          description:
            "Salată de vară din pâine veche înmuiată, roșii coapte, ceapă roșie, castravete și busuioc, cu ulei de măsline și oțet.",
          ingredients: ["pâine veche", "roșii", "ceapă roșie", "castravete", "busuioc", "oțet de vin"],
          allergens: ["gluten", "sulphites"],
          custom_allergens: [],
          dietary: { vegetarian: true, vegan: true, gluten_free: false },
          spice: "none",
          local_favorite: false,
          local_note: null,
        },
      ],
    },
    {
      title_original: "Primi",
      title_translated: "Feluri principale I – paste și supe",
      dishes: [
        {
          name_original: "Pappardelle al cinghiale",
          name_translated: "Pappardelle cu ragù de mistreț",
          pronunciation: "pap-par-DEL-le al cin-GHIA-le",
          price: "€14",
          description:
            "Paste late de casă, cu ou, servite cu un ragù de mistreț fiert lent ore întregi în vin roșu Chianti și ierburi.",
          ingredients: ["paste cu ou", "carne de mistreț", "vin Chianti", "roșii", "țelină", "morcov", "rozmarin"],
          allergens: ["gluten", "eggs", "celery", "sulphites"],
          custom_allergens: [],
          dietary: { vegetarian: false, vegan: false, gluten_free: false },
          spice: "none",
          local_favorite: true,
          local_note: "Specialitate de toamnă-iarnă în Toscana; localnicii o comandă cu un pahar de Chianti Classico.",
        },
        {
          name_original: "Ribollita",
          name_translated: "Supă toscană de legume „refiartă”",
          pronunciation: "ri-bol-LI-ta",
          price: "€11",
          description:
            "Supă groasă de legume, fasole albă și varză neagră, îngroșată cu pâine veche și reîncălzită a doua zi – de aici numele.",
          ingredients: ["fasole cannellini", "varză neagră", "pâine veche", "morcov", "țelină", "ceapă", "ulei de măsline"],
          allergens: ["gluten", "celery"],
          custom_allergens: [],
          dietary: { vegetarian: true, vegan: true, gluten_free: false },
          spice: "none",
          local_favorite: true,
          local_note: "Se servește cu un fir generos de ulei de măsline crud deasupra – cere „olio nuovo” dacă e sezonul.",
        },
        {
          name_original: "Spaghetti alle vongole",
          name_translated: "Spaghete cu scoici",
          pronunciation: "spa-GHET-ti al-le VON-go-le",
          price: "€16",
          description: "Spaghete cu scoici proaspete, usturoi, vin alb, pătrunjel și un strop de ardei iute.",
          ingredients: ["spaghete", "scoici vongole", "usturoi", "vin alb", "pătrunjel", "ardei iute"],
          allergens: ["gluten", "molluscs", "sulphites"],
          custom_allergens: [],
          dietary: { vegetarian: false, vegan: false, gluten_free: false },
          spice: "mild",
          local_favorite: false,
          local_note: "Italienii nu pun niciodată parmezan pe paste cu fructe de mare.",
        },
      ],
    },
    {
      title_original: "Secondi",
      title_translated: "Feluri principale II – carne",
      dishes: [
        {
          name_original: "Bistecca alla fiorentina",
          name_translated: "Friptură florentină de vită",
          pronunciation: "bi-STEC-ca al-la fio-ren-TI-na",
          price: "€55/kg",
          description:
            "T-bone gros de vită Chianina, la grătar pe jar, servit în sânge, doar cu sare grunjoasă, piper și ulei de măsline.",
          ingredients: ["vită Chianina", "sare grunjoasă", "piper negru", "ulei de măsline"],
          allergens: [],
          custom_allergens: [],
          dietary: { vegetarian: false, vegan: false, gluten_free: true },
          spice: "none",
          local_favorite: true,
          local_note: "Se vinde la kilogram (de obicei minim 1 kg, pentru 2 persoane) și se servește doar „al sangue”.",
        },
        {
          name_original: "Lampredotto",
          name_translated: "Burtă de vită fiartă, în stil florentin",
          pronunciation: "lam-pre-DOT-to",
          price: "€10",
          description:
            "Al patrulea stomac al vitei, fiert lent în supă de legume, servit cu salsa verde de pătrunjel și sos picant.",
          ingredients: ["burtă de vită", "supă de legume", "salsa verde", "pătrunjel", "capere", "ardei iute"],
          allergens: ["celery", "fish"],
          custom_allergens: [],
          dietary: { vegetarian: false, vegan: false, gluten_free: true },
          spice: "medium",
          local_favorite: true,
          local_note: "Mâncarea de stradă a florentinilor; se cere „bagnato” – cu chifla înmuiată în zeamă.",
        },
      ],
    },
    {
      title_original: "Dolci",
      title_translated: "Deserturi",
      dishes: [
        {
          name_original: "Cantucci e Vin Santo",
          name_translated: "Biscuiți cu migdale și vin dulce",
          pronunciation: "can-TU-ci e vin SAN-to",
          price: "€7",
          description: "Biscuiți crocanți cu migdale, copți de două ori, serviți cu un pahar de vin dulce toscan pentru înmuiat.",
          ingredients: ["făină", "migdale", "ouă", "zahăr", "vin Vin Santo"],
          allergens: ["gluten", "eggs", "nuts", "sulphites"],
          custom_allergens: [],
          dietary: { vegetarian: true, vegan: false, gluten_free: false },
          spice: "none",
          local_favorite: true,
          local_note: "Biscuitul se înmoaie direct în vin – e perfect acceptat, chiar așteptat.",
        },
        {
          name_original: "Tiramisù della casa",
          name_translated: "Tiramisu de casă",
          pronunciation: "ti-ra-mi-SU",
          price: "€7",
          description: "Pișcoturi înmuiate în espresso, straturi de cremă de mascarpone cu ou și cacao deasupra.",
          ingredients: ["pișcoturi", "espresso", "mascarpone", "ouă", "zahăr", "cacao"],
          allergens: ["gluten", "eggs", "milk"],
          custom_allergens: [],
          dietary: { vegetarian: true, vegan: false, gluten_free: false },
          spice: "none",
          local_favorite: false,
          local_note: null,
        },
      ],
    },
  ],
  local_picks: [
    { dish_name_original: "Bistecca alla fiorentina", reason: "Motivul pentru care florentinii merg la trattorie în weekend – se împarte la masă." },
    { dish_name_original: "Ribollita", reason: "Comfort food-ul toscan, gătit „ca la bunica”, ieftin și sățios." },
    { dish_name_original: "Lampredotto", reason: "Gustul autentic al Florenței – rar comandat de turiști, adorat de localnici." },
  ],
  ordering_tips: [
    "Nu e obligatoriu să iei toate felurile: un primo + un secondo de împărțit e perfect normal.",
    "„Coperto” (1–3 €/persoană) apare pe nota de plată – este taxa pentru pâine și tacâmuri, nu bacșiș.",
    "Cappuccino se bea doar dimineața; după masă comandă un espresso („un caffè”).",
    "Vinul casei („vino della casa”) la carafă e de obicei bun și ieftin.",
    "Nota se cere explicit: „Il conto, per favore” – chelnerul nu o aduce din proprie inițiativă.",
  ],
};
