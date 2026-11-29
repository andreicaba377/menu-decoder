# Menu Decoder

Fotografiezi meniul unui restaurant din străinătate și primești traducerea, ce conține fiecare fel, alergenii (cei 14 din UE) și ce comandă localnicii.

**Stack:** Next.js 16 · React 19 · Tailwind CSS 4 · Motion · Lenis · Google Gemini (implicit) sau Claude

## Funcționalități

- **Scanare:** poză direct cu camera telefonului, din galerie sau drag & drop. Poza e micșorată în browser înainte de trimitere.
- **Rezultate:** traducere naturală cu pronunție, descriere și ingrediente pentru fiecare fel, alergeni, picant, vegetarian / vegan / fără gluten.
- **Alergiile tale:** le setezi o dată; felurile care le conțin sunt marcate cu roșu și pot fi ascunse.
- **Ce comandă localnicii:** recomandări și sfaturi de etichetă pentru țara respectivă.
- **Interfață în 6 limbi** (engleză implicit, română, spaniolă, franceză, germană, italiană), din meniul cu glob din colțul din dreapta sus. Traducerea meniului urmează limba aleasă, dar se poate schimba separat.
- **Mobil:** design responsive, se poate instala pe ecranul principal („Add to Home Screen”) și se deschide pe tot ecranul, ca o aplicație.
- **Istoric:** ultimele 6 scanări rămân salvate local, pe dispozitiv.
- **Fără cheie API:** pagina principală și meniul de exemplu (`/scan?demo=1`) merg fără cheie.

## Pornire

Ai nevoie de [Node.js](https://nodejs.org) 20 sau mai nou.

```bash
npm install
npm run dev
```

Deschide http://localhost:3000.

## Cheia API

Scanarea meniurilor reale are nevoie de o cheie. Creează în rădăcina proiectului un fișier `.env.local` (model în `.env.example`) și completează **una** dintre chei:

```env
# Varianta 1 (recomandată, are plan gratuit): Google Gemini
# Cheia se ia de pe https://aistudio.google.com/apikey
GEMINI_API_KEY=cheia_ta

# Varianta 2 (plătită): Claude, de pe https://platform.claude.com
ANTHROPIC_API_KEY=cheia_ta
```

- Dacă există cheia Gemini, se folosește Gemini; altfel Claude. Ca să forțezi unul anume: `AI_PROVIDER=gemini` sau `AI_PROVIDER=claude`.
- Gemini: aplicația încearcă `gemini-3.5-flash` și, dacă nu primește răspuns în 55 de secunde, trece automat pe `gemini-3.1-flash-lite`. Poți pune alt model pe primul loc cu `GEMINI_MODEL=...`.
- Pe planul gratuit Gemini există limite de cereri, iar Google poate folosi datele trimise pentru a-și îmbunătăți produsele.
- `.env.local` e ignorat de git: nu pune cheia în cod și nu o publica.

Repornește serverul după ce modifici `.env.local`.

## Pe telefon

Telefonul și calculatorul trebuie să fie în aceeași rețea Wi-Fi.

```bash
npm run phone
```

Comanda face build-ul de producție și pornește serverul pe rețeaua locală. În terminal apare o adresă de forma `Network: http://192.168.x.x:3000`; deschide-o în browserul telefonului. Dacă Windows întreabă de firewall, permite accesul pe rețele private.

Pentru instalare: în Chrome (Android) meniul ⋮ → „Add to Home screen” / „Install app”; în Safari (iPhone) butonul Share → „Add to Home Screen”.

> Pe adresa din rețeaua locală (`http://`), unele browsere permit instalarea completă doar pe HTTPS. Pe un site publicat (de exemplu pe Vercel) instalarea merge oriunde.

## Publicare (opțional)

Pe [Vercel](https://vercel.com): importă proiectul, apoi adaugă `GEMINI_API_KEY` la **Settings → Environment Variables**. Fișierul `.env.local` nu se urcă, cheia trebuie pusă acolo separat.

## Structură

| Cale | Ce conține |
| --- | --- |
| `src/app/page.tsx` | Pagina principală (animații la scroll, secțiune sticky, text care se aprinde la scroll) |
| `src/app/scan/` | Aplicația propriu-zisă |
| `src/components/scan/` | Scanare, ecranul de analiză, rezultate, filtre, panoul cu detaliile felului |
| `src/app/api/decode/route.ts` | Endpoint-ul care validează cererea și alege furnizorul AI |
| `src/lib/ai/` | Integrarea Gemini și Claude, cu promptul comun |
| `src/lib/schema.ts` | Schema răspunsului (feluri, alergeni, recomandări locale) |
| `src/i18n/` | Traducerile interfeței (câte un fișier pe limbă în `dictionaries/`) |
| `src/app/manifest.ts`, `public/icons/` | Configurația pentru instalare pe telefon |

## Comenzi

| Comandă | Ce face |
| --- | --- |
| `npm run dev` | Server de dezvoltare pe http://localhost:3000 |
| `npm run phone` | Build de producție, accesibil de pe telefon din rețeaua locală |
| `npm run build` / `npm start` | Build și pornire în producție |
| `npm run lint` | Verificare ESLint |

> Alergenii sunt estimați pe baza rețetelor tradiționale. În caz de alergii severe, confirmă întotdeauna cu personalul restaurantului.

## Versiunea pentru Anna

Folderul `anna/` construiește aceeași aplicație ca **Anna App** (bundle static, AI-ul și stocarea oferite de Anna, fără cheie API). Detalii și comenzi în [anna/README.md](anna/README.md):

```bash
npm run anna:build      # construiește anna/bundle
npm run anna:validate   # verificarea oficială Anna (--strict)
npm run anna:dev        # testare locală în simulatorul Anna
```
