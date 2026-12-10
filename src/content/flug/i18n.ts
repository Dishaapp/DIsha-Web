import type { LangCode } from "@/content/randomizer/catalog";

import { destinations, type Destination } from "./destinations";

/**
 * Sprachen der Flug-Challenge — dieselben 21 wie in der Disha-App.
 *
 *  - `videoText`  alles, was im Video zu sehen ist (Überschrift, Tafel,
 *                 Knopf, Ticket, Flug-Display)
 *  - Städtenamen  Englisch ist die Grundlage; jede Sprache überschreibt nur,
 *                 was bei ihr anders heißt. Griechisch und Japanisch stehen
 *                 vollständig in eigener Schrift. Deutsch kommt direkt aus
 *                 `destinations.ts`.
 *  - Ländernamen, Zahlen, Datum, Einheiten: `Intl` des Browsers — dafür
 *    braucht es keine eigenen Übersetzungen.
 *
 * Sprachen mit Fällen (pl, cs, sk, sl, hr, fi, hu, tr, el) setzen das Ziel in
 * der Überschrift hinter einen Doppelpunkt, damit der Name im Nominativ
 * stehen darf.
 */

export type FlugLang = LangCode;

export const FLUG_LANGS: FlugLang[] = [
  "de",
  "en",
  "cs",
  "da",
  "el",
  "es",
  "fi",
  "fr",
  "hr",
  "hu",
  "it",
  "ja",
  "nl",
  "no",
  "pl",
  "pt",
  "pt-BR",
  "sk",
  "sl",
  "sv",
  "tr",
];

export const LANGUAGE_NAMES: Record<FlugLang, string> = {
  de: "Deutsch",
  en: "English",
  cs: "Čeština",
  da: "Dansk",
  el: "Ελληνικά",
  es: "Español",
  fi: "Suomi",
  fr: "Français",
  hr: "Hrvatski",
  hu: "Magyar",
  it: "Italiano",
  ja: "日本語",
  nl: "Nederlands",
  no: "Norsk",
  pl: "Polski",
  pt: "Português (Portugal)",
  "pt-BR": "Português (Brasil)",
  sk: "Slovenčina",
  sl: "Slovenščina",
  sv: "Svenska",
  tr: "Türkçe",
};

export const isFlugLang = (v: unknown): v is FlugLang => typeof v === "string" && (FLUG_LANGS as string[]).includes(v);

/** BCP-47 für Intl. */
export function intlLocale(lang: FlugLang): string {
  if (lang === "no") return "nb-NO";
  if (lang === "pt") return "pt-PT";
  return lang;
}

/** Heimatflughafen, wenn eine Sprache zum ersten Mal gewählt wird. */
export const defaultOrigin: Record<FlugLang, string> = {
  de: "BER",
  en: "LHR",
  cs: "PRG",
  da: "CPH",
  el: "ATH",
  es: "MAD",
  fi: "HEL",
  fr: "CDG",
  hr: "ZAG",
  hu: "BUD",
  it: "FCO",
  ja: "HND",
  nl: "AMS",
  no: "OSL",
  pl: "WAW",
  pt: "LIS",
  "pt-BR": "GRU",
  sk: "BTS",
  sl: "LJU",
  sv: "ARN",
  tr: "IST",
};

/* -------------------------------------------------------------------------- */
/* Texte im Video                                                             */
/* -------------------------------------------------------------------------- */

export interface VideoText {
  /** Überschrift; „…“ wird zum Ziel */
  headline: string;
  /** Tafel, bevor gedreht wird */
  where: string;
  departure: string;
  destination: string;
  flight: string;
  spin: string;
  tear: string;
  newTrip: string;
  boardingPass: string;
  passenger: string;
  date: string;
  departs: string;
  duration: string;
  boarding: string;
  gate: string;
  seat: string;
  tearHint: string;
  /** Name auf dem Ticket, solange keiner eingetragen ist */
  defaultPassenger: string;
  /** Knopf nach dem Abreißen des Tickets: öffnet Google Flights mit der Strecke */
  checkPrice: string;
}

const NB = " "; // schmales geschütztes Leerzeichen (Französisch vor ? und !)

export const videoText: Record<FlugLang, VideoText> = {
  de: {
    headline: "Wir kaufen diese Woche für so viel ein, wie der Flug nach … kostet.",
    where: "WOHIN?",
    departure: "Abflug",
    destination: "Ziel",
    flight: "Flug",
    spin: "Globus drehen",
    tear: "Ticket abreißen",
    newTrip: "Neue Reise",
    boardingPass: "Bordkarte",
    passenger: "Passagier",
    date: "Datum",
    departs: "Abflug",
    duration: "Flugzeit",
    boarding: "Boarding",
    gate: "Gate",
    seat: "Sitz",
    tearHint: "Abreißen",
    defaultPassenger: "Wocheneinkauf",
    checkPrice: "Flugpreis checken",
  },
  en: {
    headline: "This week we're spending as much on groceries as a flight to … costs.",
    where: "WHERE TO?",
    departure: "Departure",
    destination: "Destination",
    flight: "Flight",
    spin: "Spin the globe",
    tear: "Tear off ticket",
    newTrip: "New trip",
    boardingPass: "Boarding pass",
    passenger: "Passenger",
    date: "Date",
    departs: "Departs",
    duration: "Flight time",
    boarding: "Boarding",
    gate: "Gate",
    seat: "Seat",
    tearHint: "Tear here",
    defaultPassenger: "Weekly shop",
    checkPrice: "Check flight price",
  },
  cs: {
    headline: "Tento týden nakupujeme za cenu letenky. Cíl: …",
    where: "KAM?",
    departure: "Odlet",
    destination: "Cíl",
    flight: "Let",
    spin: "Roztoč glóbus",
    tear: "Odtrhni letenku",
    newTrip: "Nová cesta",
    boardingPass: "Palubní vstupenka",
    passenger: "Cestující",
    date: "Datum",
    departs: "Odlet",
    duration: "Doba letu",
    boarding: "Nástup",
    gate: "Brána",
    seat: "Sedadlo",
    tearHint: "Odtrhnout",
    defaultPassenger: "Týdenní nákup",
    checkPrice: "Zjistit cenu letenky",
  },
  da: {
    headline: "I denne uge handler vi ind for det, en flyrejse til … koster.",
    where: "HVORHEN?",
    departure: "Afgang",
    destination: "Destination",
    flight: "Fly",
    spin: "Drej globussen",
    tear: "Riv billetten af",
    newTrip: "Ny rejse",
    boardingPass: "Boardingkort",
    passenger: "Passager",
    date: "Dato",
    departs: "Afgang",
    duration: "Flyvetid",
    boarding: "Boarding",
    gate: "Gate",
    seat: "Sæde",
    tearHint: "Riv af her",
    defaultPassenger: "Ugens indkøb",
    checkPrice: "Tjek flyprisen",
  },
  el: {
    headline: "Αυτή την εβδομάδα ψωνίζουμε με την τιμή μιας πτήσης. Προορισμός: …",
    where: "ΠΟΥ ΠΑΜΕ;",
    departure: "Αναχώρηση",
    destination: "Προορισμός",
    flight: "Πτήση",
    spin: "Γύρνα την υδρόγειο",
    tear: "Σκίσε το εισιτήριο",
    newTrip: "Νέο ταξίδι",
    boardingPass: "Κάρτα επιβίβασης",
    passenger: "Επιβάτης",
    date: "Ημερομηνία",
    departs: "Αναχώρηση",
    duration: "Διάρκεια",
    boarding: "Επιβίβαση",
    gate: "Πύλη",
    seat: "Θέση",
    tearHint: "Σκίσε εδώ",
    defaultPassenger: "Ψώνια εβδομάδας",
    checkPrice: "Δες την τιμή της πτήσης",
  },
  es: {
    headline: "Esta semana hacemos la compra con lo que cuesta un vuelo a …",
    where: "¿A DÓNDE?",
    departure: "Salida",
    destination: "Destino",
    flight: "Vuelo",
    spin: "Girar el globo",
    tear: "Arrancar el billete",
    newTrip: "Nuevo viaje",
    boardingPass: "Tarjeta de embarque",
    passenger: "Pasajero",
    date: "Fecha",
    departs: "Salida",
    duration: "Duración",
    boarding: "Embarque",
    gate: "Puerta",
    seat: "Asiento",
    tearHint: "Arrancar",
    defaultPassenger: "Compra semanal",
    checkPrice: "Ver precio del vuelo",
  },
  fi: {
    headline: "Tällä viikolla ostamme ruokaa lennon hinnalla. Kohde: …",
    where: "MINNE?",
    departure: "Lähtö",
    destination: "Kohde",
    flight: "Lento",
    spin: "Pyöräytä karttapalloa",
    tear: "Repäise lippu",
    newTrip: "Uusi matka",
    boardingPass: "Tarkastuskortti",
    passenger: "Matkustaja",
    date: "Päivä",
    departs: "Lähtö",
    duration: "Lentoaika",
    boarding: "Boarding",
    gate: "Portti",
    seat: "Paikka",
    tearHint: "Repäise",
    defaultPassenger: "Viikon ostokset",
    checkPrice: "Katso lennon hinta",
  },
  fr: {
    headline: "Cette semaine, on fait les courses pour le prix d’un vol pour …",
    where: `DESTINATION${NB}?`,
    departure: "Départ",
    destination: "Destination",
    flight: "Vol",
    spin: "Faire tourner le globe",
    tear: "Détacher le billet",
    newTrip: "Nouveau voyage",
    boardingPass: "Carte d’embarquement",
    passenger: "Passager",
    date: "Date",
    departs: "Départ",
    duration: "Durée du vol",
    boarding: "Embarquement",
    gate: "Porte",
    seat: "Siège",
    tearHint: "Détacher",
    defaultPassenger: "Courses de la semaine",
    checkPrice: "Voir le prix du vol",
  },
  hr: {
    headline: "Ovaj tjedan kupujemo namirnice za cijenu leta. Odredište: …",
    where: "KAMO?",
    departure: "Polazak",
    destination: "Odredište",
    flight: "Let",
    spin: "Zavrti globus",
    tear: "Otrgni kartu",
    newTrip: "Novo putovanje",
    boardingPass: "Ukrcajna karta",
    passenger: "Putnik",
    date: "Datum",
    departs: "Polazak",
    duration: "Trajanje leta",
    boarding: "Ukrcaj",
    gate: "Izlaz",
    seat: "Sjedalo",
    tearHint: "Otrgni",
    defaultPassenger: "Tjedna kupovina",
    checkPrice: "Provjeri cijenu leta",
  },
  hu: {
    headline: "Ezen a héten egy repülőjegy áráért vásárolunk. Úti cél: …",
    where: "HOVÁ?",
    departure: "Indulás",
    destination: "Úti cél",
    flight: "Járat",
    spin: "Pörgesd a földgömböt",
    tear: "Tépd le a jegyet",
    newTrip: "Új utazás",
    boardingPass: "Beszállókártya",
    passenger: "Utas",
    date: "Dátum",
    departs: "Indulás",
    duration: "Repülési idő",
    boarding: "Beszállás",
    gate: "Kapu",
    seat: "Ülés",
    tearHint: "Letépni",
    defaultPassenger: "Heti bevásárlás",
    checkPrice: "Jegyár megnézése",
  },
  it: {
    headline: "Questa settimana facciamo la spesa con quanto costa un volo per …",
    where: "DOVE ANDIAMO?",
    departure: "Partenza",
    destination: "Destinazione",
    flight: "Volo",
    spin: "Gira il mappamondo",
    tear: "Strappa il biglietto",
    newTrip: "Nuovo viaggio",
    boardingPass: "Carta d’imbarco",
    passenger: "Passeggero",
    date: "Data",
    departs: "Partenza",
    duration: "Durata",
    boarding: "Imbarco",
    gate: "Gate",
    seat: "Posto",
    tearHint: "Strappa qui",
    defaultPassenger: "Spesa settimanale",
    checkPrice: "Vedi il prezzo del volo",
  },
  ja: {
    headline: "今週は…行きの航空券と同じ金額で買い物します。",
    where: "どこへ？",
    departure: "出発",
    destination: "目的地",
    flight: "便",
    spin: "地球儀を回す",
    tear: "チケットを切り離す",
    newTrip: "新しい旅",
    boardingPass: "搭乗券",
    passenger: "搭乗者",
    date: "日付",
    departs: "出発",
    duration: "飛行時間",
    boarding: "搭乗",
    gate: "ゲート",
    seat: "座席",
    tearHint: "ここで切り離す",
    defaultPassenger: "今週の買い物",
    checkPrice: "航空券の値段を見る",
  },
  nl: {
    headline: "Deze week doen we boodschappen voor wat een vlucht naar … kost.",
    where: "WAARHEEN?",
    departure: "Vertrek",
    destination: "Bestemming",
    flight: "Vlucht",
    spin: "Draai de wereldbol",
    tear: "Ticket afscheuren",
    newTrip: "Nieuwe reis",
    boardingPass: "Instapkaart",
    passenger: "Passagier",
    date: "Datum",
    departs: "Vertrek",
    duration: "Vluchtduur",
    boarding: "Boarding",
    gate: "Gate",
    seat: "Stoel",
    tearHint: "Afscheuren",
    defaultPassenger: "Weekboodschappen",
    checkPrice: "Vluchtprijs bekijken",
  },
  no: {
    headline: "Denne uka handler vi mat for det en flytur til … koster.",
    where: "HVOR HEN?",
    departure: "Avgang",
    destination: "Destinasjon",
    flight: "Fly",
    spin: "Snurr globusen",
    tear: "Riv av billetten",
    newTrip: "Ny reise",
    boardingPass: "Boardingkort",
    passenger: "Passasjer",
    date: "Dato",
    departs: "Avgang",
    duration: "Flytid",
    boarding: "Boarding",
    gate: "Gate",
    seat: "Sete",
    tearHint: "Riv av her",
    defaultPassenger: "Ukens handel",
    checkPrice: "Sjekk flyprisen",
  },
  pl: {
    headline: "W tym tygodniu robimy zakupy za cenę lotu. Cel: …",
    where: "DOKĄD?",
    departure: "Wylot",
    destination: "Cel",
    flight: "Lot",
    spin: "Zakręć globusem",
    tear: "Oderwij bilet",
    newTrip: "Nowa podróż",
    boardingPass: "Karta pokładowa",
    passenger: "Pasażer",
    date: "Data",
    departs: "Wylot",
    duration: "Czas lotu",
    boarding: "Boarding",
    gate: "Wyjście",
    seat: "Miejsce",
    tearHint: "Oderwij",
    defaultPassenger: "Tygodniowe zakupy",
    checkPrice: "Sprawdź cenę lotu",
  },
  pt: {
    headline: "Esta semana fazemos as compras com o que custa um voo para …",
    where: "PARA ONDE?",
    departure: "Partida",
    destination: "Destino",
    flight: "Voo",
    spin: "Girar o globo",
    tear: "Rasgar o bilhete",
    newTrip: "Nova viagem",
    boardingPass: "Cartão de embarque",
    passenger: "Passageiro",
    date: "Data",
    departs: "Partida",
    duration: "Duração",
    boarding: "Embarque",
    gate: "Porta",
    seat: "Lugar",
    tearHint: "Rasgar aqui",
    defaultPassenger: "Compras da semana",
    checkPrice: "Ver preço do voo",
  },
  "pt-BR": {
    headline: "Essa semana a gente faz o mercado com o preço de uma passagem para …",
    where: "PARA ONDE?",
    departure: "Partida",
    destination: "Destino",
    flight: "Voo",
    spin: "Girar o globo",
    tear: "Rasgar a passagem",
    newTrip: "Nova viagem",
    boardingPass: "Cartão de embarque",
    passenger: "Passageiro",
    date: "Data",
    departs: "Partida",
    duration: "Duração",
    boarding: "Embarque",
    gate: "Portão",
    seat: "Assento",
    tearHint: "Rasgue aqui",
    defaultPassenger: "Compras da semana",
    checkPrice: "Ver preço da passagem",
  },
  sk: {
    headline: "Tento týždeň nakupujeme za cenu letenky. Cieľ: …",
    where: "KAM?",
    departure: "Odlet",
    destination: "Cieľ",
    flight: "Let",
    spin: "Roztoč glóbus",
    tear: "Odtrhni letenku",
    newTrip: "Nová cesta",
    boardingPass: "Palubný lístok",
    passenger: "Cestujúci",
    date: "Dátum",
    departs: "Odlet",
    duration: "Dĺžka letu",
    boarding: "Nástup",
    gate: "Brána",
    seat: "Sedadlo",
    tearHint: "Odtrhnúť",
    defaultPassenger: "Týždenný nákup",
    checkPrice: "Pozrieť cenu letenky",
  },
  sl: {
    headline: "Ta teden nakupujemo za ceno letalske vozovnice. Cilj: …",
    where: "KAM?",
    departure: "Odhod",
    destination: "Cilj",
    flight: "Let",
    spin: "Zavrti globus",
    tear: "Odtrgaj vozovnico",
    newTrip: "Novo potovanje",
    boardingPass: "Vstopni kupon",
    passenger: "Potnik",
    date: "Datum",
    departs: "Odhod",
    duration: "Trajanje leta",
    boarding: "Vkrcanje",
    gate: "Izhod",
    seat: "Sedež",
    tearHint: "Odtrgaj",
    defaultPassenger: "Tedenski nakup",
    checkPrice: "Preveri ceno leta",
  },
  sv: {
    headline: "Den här veckan handlar vi mat för vad ett flyg till … kostar.",
    where: "VART BÄR DET?",
    departure: "Avgång",
    destination: "Destination",
    flight: "Flyg",
    spin: "Snurra jordgloben",
    tear: "Riv av biljetten",
    newTrip: "Ny resa",
    boardingPass: "Boardingkort",
    passenger: "Passagerare",
    date: "Datum",
    departs: "Avgång",
    duration: "Flygtid",
    boarding: "Boarding",
    gate: "Gate",
    seat: "Plats",
    tearHint: "Riv av här",
    defaultPassenger: "Veckohandling",
    checkPrice: "Kolla flygpriset",
  },
  tr: {
    headline: "Bu hafta bir uçak bileti fiyatına alışveriş yapıyoruz. Rota: …",
    where: "NEREYE?",
    departure: "Kalkış",
    destination: "Varış",
    flight: "Uçuş",
    spin: "Küreyi çevir",
    tear: "Bileti kopar",
    newTrip: "Yeni seyahat",
    boardingPass: "Biniş kartı",
    passenger: "Yolcu",
    date: "Tarih",
    departs: "Kalkış",
    duration: "Uçuş süresi",
    boarding: "Biniş",
    gate: "Kapı",
    seat: "Koltuk",
    tearHint: "Buradan kopar",
    defaultPassenger: "Haftalık alışveriş",
    checkPrice: "Bilet fiyatına bak",
  },
};

/* -------------------------------------------------------------------------- */
/* Städtenamen                                                                */
/* -------------------------------------------------------------------------- */

type Names = Record<string, string>;

/** Grundlage für alle Sprachen. */
const EN: Names = {
  BER: "Berlin", HAM: "Hamburg", MUC: "Munich", FRA: "Frankfurt", CGN: "Cologne", DUS: "Düsseldorf",
  STR: "Stuttgart", GWT: "Sylt", HAJ: "Hanover", NUE: "Nuremberg", LEJ: "Leipzig", DRS: "Dresden",
  BRE: "Bremen", DTM: "Dortmund", FKB: "Karlsruhe", FMM: "Memmingen", VIE: "Vienna", SZG: "Salzburg",
  INN: "Innsbruck", ZRH: "Zurich", GVA: "Geneva", GRZ: "Graz", LNZ: "Linz", BSL: "Basel",
  BTS: "Bratislava", PMI: "Mallorca", IBZ: "Ibiza", BCN: "Barcelona", MAD: "Madrid", VLC: "Valencia",
  AGP: "Málaga", SVQ: "Seville", ALC: "Alicante", TFS: "Tenerife", LPA: "Gran Canaria", ACE: "Lanzarote",
  FUE: "Fuerteventura", LIS: "Lisbon", OPO: "Porto", FAO: "Faro", FNC: "Madeira", PDL: "Azores",
  CDG: "Paris", NCE: "Nice", MRS: "Marseille", LYS: "Lyon", BOD: "Bordeaux", AJA: "Corsica",
  LHR: "London", EDI: "Edinburgh", MAN: "Manchester", DUB: "Dublin", AMS: "Amsterdam", BRU: "Brussels",
  LUX: "Luxembourg", CPH: "Copenhagen", ARN: "Stockholm", GOT: "Gothenburg", OSL: "Oslo", BGO: "Bergen",
  TOS: "Tromsø", LYR: "Svalbard", HEL: "Helsinki", RVN: "Rovaniemi", KEF: "Reykjavík", FAE: "Faroe Islands",
  TLL: "Tallinn", RIX: "Riga", VNO: "Vilnius", WAW: "Warsaw", KRK: "Kraków", GDN: "Gdańsk",
  PRG: "Prague", BUD: "Budapest", OTP: "Bucharest", SOF: "Sofia", VAR: "Varna", FCO: "Rome",
  MXP: "Milan", VCE: "Venice", NAP: "Naples", FLR: "Florence", BLQ: "Bologna", PMO: "Palermo",
  CTA: "Catania", OLB: "Sardinia", BRI: "Bari", MLA: "Malta", SPU: "Split", DBV: "Dubrovnik",
  ZAG: "Zagreb", LJU: "Ljubljana", BEG: "Belgrade", SJJ: "Sarajevo", TGD: "Podgorica", TIA: "Tirana",
  SKP: "Skopje", ATH: "Athens", SKG: "Thessaloniki", HER: "Crete", RHO: "Rhodes", CFU: "Corfu",
  JTR: "Santorini", LCA: "Cyprus", IST: "Istanbul", AYT: "Antalya", ADB: "Izmir", BJV: "Bodrum",
  TBS: "Tbilisi", EVN: "Yerevan", GYD: "Baku", RAK: "Marrakesh", AGA: "Agadir", TUN: "Tunis",
  DJE: "Djerba", CAI: "Cairo", HRG: "Hurghada", TLV: "Tel Aviv", AMM: "Amman", BEY: "Beirut",
  DXB: "Dubai", AUH: "Abu Dhabi", DOH: "Doha", MCT: "Muscat", RUH: "Riyadh", CPT: "Cape Town",
  JNB: "Johannesburg", WDH: "Windhoek", VFA: "Victoria Falls", NBO: "Nairobi", MBA: "Mombasa",
  ZNZ: "Zanzibar", JRO: "Kilimanjaro", KGL: "Kigali", ADD: "Addis Ababa", ACC: "Accra", LOS: "Lagos",
  DSS: "Dakar", SID: "Cape Verde", MRU: "Mauritius", SEZ: "Seychelles", TNR: "Madagascar",
  BKK: "Bangkok", HKT: "Phuket", USM: "Koh Samui", CNX: "Chiang Mai", DPS: "Bali", CGK: "Jakarta",
  SIN: "Singapore", KUL: "Kuala Lumpur", HAN: "Hanoi", SGN: "Ho Chi Minh", DAD: "Da Nang", MNL: "Manila",
  CEB: "Cebu", HKG: "Hong Kong", TPE: "Taipei", HND: "Tokyo", KIX: "Osaka", ICN: "Seoul",
  PEK: "Beijing", PVG: "Shanghai", DEL: "Delhi", BOM: "Mumbai", GOI: "Goa", CMB: "Colombo",
  MLE: "Maldives", KTM: "Kathmandu", ALA: "Almaty", TAS: "Tashkent", UBN: "Ulaanbaatar",
  JFK: "New York", BOS: "Boston", IAD: "Washington", MIA: "Miami", MCO: "Orlando", ORD: "Chicago",
  DEN: "Denver", LAX: "Los Angeles", SFO: "San Francisco", LAS: "Las Vegas", SEA: "Seattle",
  HNL: "Hawaii", ANC: "Alaska", YYZ: "Toronto", YUL: "Montreal", YVR: "Vancouver", GOH: "Greenland",
  MEX: "Mexico City", CUN: "Cancún", HAV: "Havana", PUJ: "Punta Cana", MBJ: "Jamaica", BGI: "Barbados",
  SJO: "Costa Rica", PTY: "Panama City", BOG: "Bogotá", CTG: "Cartagena", LIM: "Lima", CUZ: "Cusco",
  UIO: "Quito", GPS: "Galápagos", GIG: "Rio de Janeiro", GRU: "São Paulo", SSA: "Salvador",
  EZE: "Buenos Aires", USH: "Ushuaia", SCL: "Santiago", IPC: "Easter Island", MVD: "Montevideo",
  LPB: "La Paz", SYD: "Sydney", MEL: "Melbourne", BNE: "Brisbane", PER: "Perth", CNS: "Cairns",
  AKL: "Auckland", ZQN: "Queenstown", NAN: "Fiji", PPT: "Tahiti",
};

/** Abweichungen vom Englischen (Griechisch und Japanisch vollständig). */
const LOCAL: Partial<Record<FlugLang, Names>> = {
  fr: {
    HAM: "Hambourg", FRA: "Francfort", HAJ: "Hanovre", DRS: "Dresde", BRE: "Brême", VIE: "Vienne",
    GVA: "Genève", BSL: "Bâle", SZG: "Salzbourg", PMI: "Majorque", SVQ: "Séville", VLC: "Valence",
    AGP: "Malaga", LPA: "Grande Canarie", FNC: "Madère", PDL: "Açores", LIS: "Lisbonne", AJA: "Corse",
    LHR: "Londres", EDI: "Édimbourg", BRU: "Bruxelles", CPH: "Copenhague", GOT: "Göteborg",
    KEF: "Reykjavik", FAE: "Féroé", WAW: "Varsovie", KRK: "Cracovie", OTP: "Bucarest", MXP: "Milan",
    VCE: "Venise", NAP: "Naples", FLR: "Florence", BLQ: "Bologne", PMO: "Palerme", CTA: "Catane",
    OLB: "Sardaigne", MLA: "Malte", ATH: "Athènes", SKG: "Thessalonique", HER: "Crète", CFU: "Corfou",
    LCA: "Chypre", TBS: "Tbilissi", EVN: "Erevan", GYD: "Bakou", RAK: "Marrakech", CAI: "Le Caire",
    BEY: "Beyrouth", DXB: "Dubaï", AUH: "Abou Dhabi", MCT: "Mascate", RUH: "Riyad", CPT: "Le Cap",
    ADD: "Addis-Abeba", SID: "Cap-Vert", MRU: "Maurice", SIN: "Singapour", ICN: "Séoul", PEK: "Pékin",
    BOM: "Bombay", KTM: "Katmandou", TAS: "Tachkent", UBN: "Oulan-Bator", HNL: "Hawaï", YUL: "Montréal",
    GOH: "Groenland", MEX: "Mexico", HAV: "La Havane", MBJ: "Jamaïque", BGI: "Barbade", PTY: "Panama",
    CTG: "Carthagène", IPC: "Île de Pâques", NAN: "Fidji", JNB: "Johannesburg",
  },
  es: {
    MUC: "Múnich", HAM: "Hamburgo", FRA: "Fráncfort", CGN: "Colonia", HAJ: "Hannover", NUE: "Núremberg",
    DRS: "Dresde", VIE: "Viena", ZRH: "Zúrich", GVA: "Ginebra", BSL: "Basilea", SZG: "Salzburgo",
    SVQ: "Sevilla", PDL: "Azores", LIS: "Lisboa", OPO: "Oporto", NCE: "Niza", MRS: "Marsella",
    BOD: "Burdeos", AJA: "Córcega", LHR: "Londres", EDI: "Edimburgo", MAN: "Mánchester", AMS: "Ámsterdam",
    BRU: "Bruselas", LUX: "Luxemburgo", CPH: "Copenhague", ARN: "Estocolmo", GOT: "Gotemburgo",
    KEF: "Reikiavik", FAE: "Islas Feroe", WAW: "Varsovia", KRK: "Cracovia", GDN: "Gdansk", PRG: "Praga",
    OTP: "Bucarest", FCO: "Roma", MXP: "Milán", VCE: "Venecia", NAP: "Nápoles", FLR: "Florencia",
    BLQ: "Bolonia", OLB: "Cerdeña", BEG: "Belgrado", ATH: "Atenas", SKG: "Salónica", HER: "Creta",
    RHO: "Rodas", CFU: "Corfú", LCA: "Chipre", IST: "Estambul", ADB: "Esmirna", TBS: "Tiflis",
    EVN: "Ereván", GYD: "Bakú", RAK: "Marrakech", TUN: "Túnez", CAI: "El Cairo", AMM: "Amán",
    DXB: "Dubái", AUH: "Abu Dabi", MCT: "Mascate", RUH: "Riad", CPT: "Ciudad del Cabo",
    JNB: "Johannesburgo", ZNZ: "Zanzíbar", ADD: "Adís Abeba", SID: "Cabo Verde", MRU: "Mauricio",
    SIN: "Singapur", TPE: "Taipéi", HND: "Tokio", ICN: "Seúl", PEK: "Pekín", PVG: "Shanghái",
    BOM: "Bombay", MLE: "Maldivas", KTM: "Katmandú", TAS: "Taskent", UBN: "Ulán Bator",
    JFK: "Nueva York", HNL: "Hawái", GOH: "Groenlandia", MEX: "Ciudad de México", HAV: "La Habana",
    PTY: "Panamá", GIG: "Río de Janeiro", IPC: "Isla de Pascua", NAN: "Fiyi", PPT: "Tahití",
    SYD: "Sídney",
  },
  it: {
    MUC: "Monaco di Baviera", HAM: "Amburgo", FRA: "Francoforte", CGN: "Colonia", STR: "Stoccarda",
    HAJ: "Hannover", NUE: "Norimberga", LEJ: "Lipsia", DRS: "Dresda", BRE: "Brema", ZRH: "Zurigo",
    GVA: "Ginevra", BSL: "Basilea", SZG: "Salisburgo", PMI: "Maiorca", SVQ: "Siviglia", AGP: "Malaga",
    PDL: "Azzorre", LIS: "Lisbona", NCE: "Nizza", MRS: "Marsiglia", LYS: "Lione", LHR: "Londra",
    EDI: "Edimburgo", BRU: "Bruxelles", LUX: "Lussemburgo", CPH: "Copenaghen", ARN: "Stoccolma",
    GOT: "Göteborg", FAE: "Fær Øer", WAW: "Varsavia", KRK: "Cracovia", GDN: "Danzica", PRG: "Praga",
    OTP: "Bucarest", FCO: "Roma", MXP: "Milano", VCE: "Venezia", NAP: "Napoli", FLR: "Firenze",
    OLB: "Sardegna", SPU: "Spalato", ZAG: "Zagabria", LJU: "Lubiana", BEG: "Belgrado", ATH: "Atene",
    SKG: "Salonicco", HER: "Creta", RHO: "Rodi", CFU: "Corfù", LCA: "Cipro", ADB: "Smirne",
    EVN: "Erevan", RAK: "Marrakech", TUN: "Tunisi", CAI: "Il Cairo", MCT: "Mascate", RUH: "Riad",
    CPT: "Città del Capo", VFA: "Cascate Vittoria", ADD: "Addis Abeba", SID: "Capo Verde",
    ICN: "Seul", PEK: "Pechino", MLE: "Maldive", GOH: "Groenlandia", MEX: "Città del Messico",
    HAV: "L’Avana", MBJ: "Giamaica", PTY: "Panamá", IPC: "Isola di Pasqua", NAN: "Figi",
  },
  pt: {
    MUC: "Munique", HAM: "Hamburgo", CGN: "Colónia", STR: "Estugarda", NUE: "Nuremberga", VIE: "Viena",
    ZRH: "Zurique", GVA: "Genebra", BSL: "Basileia", SZG: "Salzburgo", PMI: "Maiorca", SVQ: "Sevilha",
    VLC: "Valência", LPA: "Gran Canária", PDL: "Açores", LIS: "Lisboa", MRS: "Marselha", BOD: "Bordéus",
    AJA: "Córsega", LHR: "Londres", EDI: "Edimburgo", BRU: "Bruxelas", LUX: "Luxemburgo",
    AMS: "Amesterdão", CPH: "Copenhaga", ARN: "Estocolmo", GOT: "Gotemburgo", KEF: "Reiquiavique",
    FAE: "Ilhas Faroé", WAW: "Varsóvia", KRK: "Cracóvia", PRG: "Praga", OTP: "Bucareste", FCO: "Roma",
    MXP: "Milão", VCE: "Veneza", NAP: "Nápoles", FLR: "Florença", BLQ: "Bolonha", CTA: "Catânia",
    OLB: "Sardenha", BEG: "Belgrado", ATH: "Atenas", SKG: "Salónica", RHO: "Rodes", LCA: "Chipre",
    IST: "Istambul", ADB: "Esmirna", EVN: "Erevan", RAK: "Marraquexe", TUN: "Tunes", BEY: "Beirute",
    RUH: "Riade", MCT: "Mascate", CPT: "Cidade do Cabo", JNB: "Joanesburgo", ADD: "Adis Abeba",
    SID: "Cabo Verde", MRU: "Maurícia", SEZ: "Seicheles", TNR: "Madagáscar", SIN: "Singapura",
    HND: "Tóquio", ICN: "Seul", PEK: "Pequim", PVG: "Xangai", DEL: "Deli", BOM: "Bombaim",
    MLE: "Maldivas", KTM: "Katmandu", UBN: "Ulan Bator", JFK: "Nova Iorque", HNL: "Havai",
    GOH: "Gronelândia", MEX: "Cidade do México", PTY: "Panamá", IPC: "Ilha da Páscoa", PPT: "Taiti",
  },
  "pt-BR": {
    MUC: "Munique", HAM: "Hamburgo", CGN: "Colônia", VIE: "Viena", ZRH: "Zurique", GVA: "Genebra",
    BSL: "Basileia", SZG: "Salzburgo", PMI: "Maiorca", SVQ: "Sevilha", VLC: "Valência",
    LPA: "Gran Canária", PDL: "Açores", LIS: "Lisboa", MRS: "Marselha", AJA: "Córsega", LHR: "Londres",
    EDI: "Edimburgo", BRU: "Bruxelas", LUX: "Luxemburgo", AMS: "Amsterdã", CPH: "Copenhague",
    ARN: "Estocolmo", GOT: "Gotemburgo", FAE: "Ilhas Faroé", WAW: "Varsóvia", KRK: "Cracóvia",
    PRG: "Praga", OTP: "Bucareste", FCO: "Roma", MXP: "Milão", VCE: "Veneza", NAP: "Nápoles",
    FLR: "Florença", BLQ: "Bolonha", CTA: "Catânia", OLB: "Sardenha", BEG: "Belgrado", ATH: "Atenas",
    SKG: "Tessalônica", RHO: "Rodes", LCA: "Chipre", IST: "Istambul", ADB: "Esmirna", TUN: "Túnis",
    BEY: "Beirute", MCT: "Mascate", CPT: "Cidade do Cabo", JNB: "Joanesburgo", ADD: "Adis Abeba",
    SID: "Cabo Verde", MRU: "Maurício", SIN: "Singapura", HND: "Tóquio", ICN: "Seul", PEK: "Pequim",
    PVG: "Xangai", DEL: "Délhi", MLE: "Maldivas", KTM: "Katmandu", JFK: "Nova York", HNL: "Havaí",
    GOH: "Groenlândia", MEX: "Cidade do México", PTY: "Panamá", IPC: "Ilha de Páscoa", PPT: "Taiti",
  },
  nl: {
    MUC: "München", CGN: "Keulen", HAJ: "Hannover", NUE: "Neurenberg", VIE: "Wenen", ZRH: "Zürich",
    GVA: "Genève", BSL: "Bazel", PDL: "Azoren", LIS: "Lissabon", AJA: "Corsica", LHR: "Londen",
    BRU: "Brussel", LUX: "Luxemburg", CPH: "Kopenhagen", GOT: "Göteborg", LYR: "Spitsbergen",
    KEF: "Reykjavik", FAE: "Faeröer", WAW: "Warschau", KRK: "Krakau", PRG: "Praag", BUD: "Boedapest",
    OTP: "Boekarest", MXP: "Milaan", VCE: "Venetië", NAP: "Napels", OLB: "Sardinië", ATH: "Athene",
    HER: "Kreta", RHO: "Rhodos", CFU: "Korfoe", BEG: "Belgrado", CAI: "Caïro", BEY: "Beiroet",
    CPT: "Kaapstad", SID: "Kaapverdië", SEZ: "Seychellen", TNR: "Madagaskar", HND: "Tokio", ICN: "Seoel",
    PEK: "Peking", MLE: "Malediven", TAS: "Tasjkent", HNL: "Hawaï", GOH: "Groenland", MEX: "Mexico-Stad",
    PTY: "Panama-Stad", IPC: "Paaseiland",
  },
  da: {
    MUC: "München", HAM: "Hamborg", CGN: "Köln", NUE: "Nürnberg", VIE: "Wien", ZRH: "Zürich",
    GVA: "Genève", PDL: "Azorerne", LIS: "Lissabon", AJA: "Korsika", BRU: "Bruxelles", CPH: "København",
    GOT: "Göteborg", KEF: "Reykjavik", FAE: "Færøerne", WAW: "Warszawa", PRG: "Prag", OTP: "Bukarest",
    FCO: "Rom", MXP: "Milano", VCE: "Venedig", NAP: "Napoli", FLR: "Firenze", OLB: "Sardinien",
    ATH: "Athen", HER: "Kreta", RHO: "Rhodos", CFU: "Korfu", LCA: "Cypern", BEG: "Beograd", CAI: "Kairo",
    CPT: "Kapstaden", SID: "Kap Verde", SEZ: "Seychellerne", TNR: "Madagaskar", MLE: "Maldiverne",
    GOH: "Grønland", IPC: "Påskeøen", ADD: "Addis Abeba",
  },
  no: {
    MUC: "München", CGN: "Köln", NUE: "Nürnberg", VIE: "Wien", ZRH: "Zürich", GVA: "Genève",
    PDL: "Asorene", LIS: "Lisboa", AJA: "Korsika", BRU: "Brussel", CPH: "København", GOT: "Göteborg",
    FAE: "Færøyene", WAW: "Warszawa", PRG: "Praha", OTP: "Bucuresti", FCO: "Roma", MXP: "Milano",
    VCE: "Venezia", NAP: "Napoli", FLR: "Firenze", ATH: "Athen", HER: "Kreta", RHO: "Rhodos",
    CFU: "Korfu", LCA: "Kypros", BEG: "Beograd", CAI: "Kairo", SID: "Kapp Verde", SEZ: "Seychellene",
    TNR: "Madagaskar", MLE: "Maldivene", GOH: "Grønland", MEX: "Mexico by", HAV: "Havanna",
    IPC: "Påskeøya", ADD: "Addis Abeba",
  },
  sv: {
    MUC: "München", CGN: "Köln", HAJ: "Hannover", NUE: "Nürnberg", VIE: "Wien", ZRH: "Zürich",
    GVA: "Genève", SVQ: "Sevilla", TFS: "Teneriffa", LIS: "Lissabon", PDL: "Azorerna", AJA: "Korsika",
    BRU: "Bryssel", CPH: "Köpenhamn", GOT: "Göteborg", KEF: "Reykjavik", FAE: "Färöarna",
    WAW: "Warszawa", PRG: "Prag", OTP: "Bukarest", FCO: "Rom", MXP: "Milano", VCE: "Venedig",
    NAP: "Neapel", FLR: "Florens", OLB: "Sardinien", ATH: "Aten", HER: "Kreta", RHO: "Rhodos",
    CFU: "Korfu", LCA: "Cypern", BEG: "Belgrad", EVN: "Jerevan", RAK: "Marrakech", CAI: "Kairo",
    CPT: "Kapstaden", ADD: "Addis Abeba", SID: "Kap Verde", SEZ: "Seychellerna", TNR: "Madagaskar",
    PEK: "Peking", MLE: "Maldiverna", KTM: "Katmandu", TAS: "Tasjkent", GOH: "Grönland",
    HAV: "Havanna", IPC: "Påskön",
  },
  fi: {
    MUC: "München", HAM: "Hampuri", CGN: "Köln", VIE: "Wien", ZRH: "Zürich", GVA: "Geneve",
    SVQ: "Sevilla", TFS: "Teneriffa", LIS: "Lissabon", PDL: "Azorit", NCE: "Nizza", AJA: "Korsika",
    LHR: "Lontoo", BRU: "Bryssel", CPH: "Kööpenhamina", ARN: "Tukholma", GOT: "Göteborg",
    LYR: "Huippuvuoret", KEF: "Reykjavik", FAE: "Färsaaret", TLL: "Tallinna", RIX: "Riika",
    VNO: "Vilna", WAW: "Varsova", KRK: "Krakova", PRG: "Praha", OTP: "Bukarest", FCO: "Rooma",
    MXP: "Milano", VCE: "Venetsia", NAP: "Napoli", FLR: "Firenze", ATH: "Ateena", HER: "Kreeta",
    RHO: "Rodos", CFU: "Korfu", LCA: "Kypros", BEG: "Belgrad", CAI: "Kairo", CPT: "Kapkaupunki",
    ZNZ: "Sansibar", ADD: "Addis Abeba", SID: "Kap Verde", SEZ: "Seychellit", TNR: "Madagaskar",
    HND: "Tokio", ICN: "Soul", PEK: "Peking", MLE: "Malediivit", HNL: "Havaiji", GOH: "Grönlanti",
    HAV: "Havanna", MBJ: "Jamaika", IPC: "Pääsiäissaari", NAN: "Fidži",
  },
  pl: {
    MUC: "Monachium", CGN: "Kolonia", HAJ: "Hanower", NUE: "Norymberga", LEJ: "Lipsk", DRS: "Drezno",
    BRE: "Brema", VIE: "Wiedeń", ZRH: "Zurych", GVA: "Genewa", BSL: "Bazylea", PMI: "Majorka",
    SVQ: "Sewilla", VLC: "Walencja", TFS: "Teneryfa", LIS: "Lizbona", FNC: "Madera", PDL: "Azory",
    CDG: "Paryż", NCE: "Nicea", MRS: "Marsylia", AJA: "Korsyka", LHR: "Londyn", EDI: "Edynburg",
    BRU: "Bruksela", LUX: "Luksemburg", CPH: "Kopenhaga", ARN: "Sztokholm", GOT: "Göteborg",
    FAE: "Wyspy Owcze", TLL: "Tallin", RIX: "Ryga", VNO: "Wilno", WAW: "Warszawa", PRG: "Praga",
    BUD: "Budapeszt", OTP: "Bukareszt", VAR: "Warna", FCO: "Rzym", MXP: "Mediolan", VCE: "Wenecja",
    NAP: "Neapol", FLR: "Florencja", BLQ: "Bolonia", CTA: "Katania", OLB: "Sardynia", BEG: "Belgrad",
    SJJ: "Sarajewo", ATH: "Ateny", SKG: "Saloniki", HER: "Kreta", RHO: "Rodos", LCA: "Cypr",
    IST: "Stambuł", EVN: "Erywań", RAK: "Marrakesz", CAI: "Kair", TLV: "Tel Awiw", BEY: "Bejrut",
    DXB: "Dubaj", AUH: "Abu Zabi", MCT: "Maskat", RUH: "Rijad", CPT: "Kapsztad", WDH: "Windhuk",
    ADD: "Addis Abeba", SID: "Cabo Verde", SEZ: "Seszele",
    TNR: "Madagaskar", SIN: "Singapur", HKG: "Hongkong", TPE: "Tajpej", HND: "Tokio", ICN: "Seul",
    PEK: "Pekin", PVG: "Szanghaj", BOM: "Bombaj", MLE: "Malediwy", TAS: "Taszkent", UBN: "Ułan Bator",
    JFK: "Nowy Jork", IAD: "Waszyngton", HNL: "Hawaje", GOH: "Grenlandia", MEX: "Meksyk",
    HAV: "Hawana", MBJ: "Jamajka", SJO: "Kostaryka", CTG: "Kartagena", IPC: "Rapa Nui", NAN: "Fidżi",
  },
  cs: {
    MUC: "Mnichov", HAM: "Hamburk", CGN: "Kolín nad Rýnem", NUE: "Norimberk", LEJ: "Lipsko",
    DRS: "Drážďany", BRE: "Brémy", VIE: "Vídeň", ZRH: "Curych", GVA: "Ženeva", BSL: "Basilej",
    SZG: "Salcburk", VLC: "Valencie", LIS: "Lisabon", PDL: "Azory", CDG: "Paříž", AJA: "Korsika",
    LHR: "Londýn", BRU: "Brusel", LUX: "Lucemburk", CPH: "Kodaň", LYR: "Špicberky",
    FAE: "Faerské ostrovy", WAW: "Varšava", KRK: "Krakov", GDN: "Gdaňsk", PRG: "Praha",
    BUD: "Budapešť", OTP: "Bukurešť", SOF: "Sofie", FCO: "Řím", MXP: "Milán", VCE: "Benátky",
    NAP: "Neapol", FLR: "Florencie", BLQ: "Boloňa", OLB: "Sardinie", BEG: "Bělehrad", ATH: "Atény",
    SKG: "Soluň", HER: "Kréta", LCA: "Kypr", EVN: "Jerevan", RAK: "Marrákeš", CAI: "Káhira",
    BEY: "Bejrút", DXB: "Dubaj", AUH: "Abú Zabí", DOH: "Dauhá", RUH: "Rijád", CPT: "Kapské Město",
    SID: "Kapverdy", MRU: "Mauricius", SEZ: "Seychely", TNR: "Madagaskar", SIN: "Singapur",
    HKG: "Hongkong", TPE: "Tchaj-pej", HND: "Tokio", ICN: "Soul", PVG: "Šanghaj", DEL: "Dillí",
    BOM: "Bombaj", MLE: "Maledivy", KTM: "Káthmándú", TAS: "Taškent", UBN: "Ulánbátar",
    HNL: "Havaj", ANC: "Aljaška", GOH: "Grónsko", MEX: "Mexiko", MBJ: "Jamajka", SJO: "Kostarika",
    GPS: "Galapágy", IPC: "Rapa Nui", NAN: "Fidži",
  },
  sk: {
    MUC: "Mníchov", CGN: "Kolín", NUE: "Norimberg", LEJ: "Lipsko", DRS: "Drážďany", BRE: "Brémy",
    VIE: "Viedeň", GVA: "Ženeva", BSL: "Bazilej", LIS: "Lisabon", PDL: "Azory", CDG: "Paríž",
    AJA: "Korzika", LHR: "Londýn", BRU: "Brusel", CPH: "Kodaň", ARN: "Štokholm",
    FAE: "Faerské ostrovy", WAW: "Varšava", KRK: "Krakov", PRG: "Praha", BUD: "Budapešť",
    OTP: "Bukurešť", FCO: "Rím", MXP: "Miláno", VCE: "Benátky", NAP: "Neapol", FLR: "Florencia",
    OLB: "Sardínia", BEG: "Belehrad", ATH: "Atény", SKG: "Solún", HER: "Kréta", LCA: "Cyprus",
    EVN: "Jerevan", CAI: "Káhira", BEY: "Bejrút", DXB: "Dubaj", RUH: "Rijád", CPT: "Kapské Mesto",
    SID: "Kapverdy", MRU: "Maurícius", SEZ: "Seychely", TNR: "Madagaskar", SIN: "Singapur",
    HKG: "Hongkong", HND: "Tokio", ICN: "Soul", PVG: "Šanghaj", DEL: "Dillí", BOM: "Bombaj",
    MLE: "Maldivy", KTM: "Káthmandu", HNL: "Havaj", ANC: "Aljaška", GOH: "Grónsko", MEX: "Mexiko",
    MBJ: "Jamajka", SJO: "Kostarika", GPS: "Galapágy", IPC: "Rapa Nui", NAN: "Fidži",
  },
  sl: {
    MUC: "München", CGN: "Köln", VIE: "Dunaj", ZRH: "Zürich", GVA: "Ženeva", LIS: "Lizbona",
    PDL: "Azori", CDG: "Pariz", NCE: "Nica", AJA: "Korzika", BRU: "Bruselj", CPH: "København",
    FAE: "Ferski otoki", WAW: "Varšava", KRK: "Krakov", PRG: "Praga", BUD: "Budimpešta",
    OTP: "Bukarešta", FCO: "Rim", MXP: "Milano", VCE: "Benetke", NAP: "Neapelj", FLR: "Firence",
    OLB: "Sardinija", ATH: "Atene", SKG: "Solun", HER: "Kreta", RHO: "Rodos", CFU: "Krf",
    LCA: "Ciper", BEG: "Beograd", CAI: "Kairo", BEY: "Bejrut", CPT: "Kapsko mesto", SID: "Cabo Verde",
    SEZ: "Sejšeli", TNR: "Madagaskar", SIN: "Singapur", HND: "Tokio", PEK: "Peking", MLE: "Maldivi",
    HNL: "Havaji", GOH: "Grenlandija", MBJ: "Jamajka", SJO: "Kostarika", IPC: "Velikonočni otok",
    NAN: "Fidži",
  },
  hr: {
    MUC: "München", CGN: "Köln", VIE: "Beč", ZRH: "Zürich", GVA: "Ženeva", LIS: "Lisabon",
    PDL: "Azori", CDG: "Pariz", NCE: "Nica", AJA: "Korzika", BRU: "Bruxelles", CPH: "Kopenhagen",
    FAE: "Farski otoci", WAW: "Varšava", KRK: "Krakov", PRG: "Prag", BUD: "Budimpešta",
    OTP: "Bukurešt", FCO: "Rim", MXP: "Milano", VCE: "Venecija", NAP: "Napulj", FLR: "Firenca",
    OLB: "Sardinija", ATH: "Atena", SKG: "Solun", HER: "Kreta", RHO: "Rodos", CFU: "Krf",
    LCA: "Cipar", BEG: "Beograd", CAI: "Kairo", BEY: "Bejrut", SID: "Cabo Verde", MRU: "Mauricijus",
    SEZ: "Sejšeli", TNR: "Madagaskar", SIN: "Singapur", HND: "Tokio", PEK: "Peking", PVG: "Šangaj",
    MLE: "Maldivi", HNL: "Havaji", ANC: "Aljaska", GOH: "Grenland", MBJ: "Jamajka", SJO: "Kostarika",
    IPC: "Uskršnji otok", NAN: "Fidži",
  },
  hu: {
    MUC: "München", CGN: "Köln", VIE: "Bécs", ZRH: "Zürich", GVA: "Genf", BSL: "Bázel",
    LIS: "Lisszabon", PDL: "Azori-szigetek", CDG: "Párizs", NCE: "Nizza", AJA: "Korzika",
    BRU: "Brüsszel", CPH: "Koppenhága", FAE: "Feröer", WAW: "Varsó", KRK: "Krakkó", PRG: "Prága",
    FCO: "Róma", MXP: "Milánó", VCE: "Velence", NAP: "Nápoly", OLB: "Szardínia", BEG: "Belgrád",
    SJJ: "Szarajevó", ATH: "Athén", SKG: "Szaloniki", HER: "Kréta", RHO: "Rodosz", LCA: "Ciprus",
    IST: "Isztambul", TBS: "Tbiliszi", EVN: "Jereván", RAK: "Marrákes", CAI: "Kairó", BEY: "Bejrút",
    DXB: "Dubaj", AUH: "Abu-Dzabi", MCT: "Maszkat", RUH: "Rijád", CPT: "Fokváros", ZNZ: "Zanzibár",
    ADD: "Addisz-Abeba", SID: "Cabo Verde", TNR: "Madagaszkár", SIN: "Szingapúr", HKG: "Hongkong",
    TPE: "Tajpej", HND: "Tokió", ICN: "Szöul", PVG: "Sanghaj", MLE: "Maldív-szigetek",
    TAS: "Taskent", UBN: "Ulánbátor", ANC: "Alaszka", GOH: "Grönland", MEX: "Mexikóváros",
    HAV: "Havanna", PTY: "Panamaváros", IPC: "Húsvét-sziget", NAN: "Fidzsi",
  },
  tr: {
    MUC: "Münih", CGN: "Köln", NUE: "Nürnberg", VIE: "Viyana", ZRH: "Zürih", GVA: "Cenevre",
    LIS: "Lizbon", PDL: "Azorlar", AJA: "Korsika", LHR: "Londra", BRU: "Brüksel", LUX: "Lüksemburg",
    CPH: "Kopenhag", FAE: "Faroe Adaları", WAW: "Varşova", KRK: "Krakov", PRG: "Prag",
    BUD: "Budapeşte", OTP: "Bükreş", SOF: "Sofya", FCO: "Roma", MXP: "Milano", VCE: "Venedik",
    NAP: "Napoli", FLR: "Floransa", OLB: "Sardinya", BEG: "Belgrad", SJJ: "Saraybosna", TIA: "Tiran",
    SKP: "Üsküp", ATH: "Atina", SKG: "Selanik", HER: "Girit", RHO: "Rodos", LCA: "Kıbrıs",
    IST: "İstanbul", ADB: "İzmir", TBS: "Tiflis", EVN: "Erivan", GYD: "Bakü", RAK: "Marakeş",
    TUN: "Tunus", DJE: "Cerbe", CAI: "Kahire", BEY: "Beyrut", AUH: "Abu Dabi", MCT: "Maskat",
    RUH: "Riyad", SID: "Yeşil Burun", SEZ: "Seyşeller", TNR: "Madagaskar", SIN: "Singapur",
    ICN: "Seul", PEK: "Pekin", PVG: "Şanghay", MLE: "Maldivler", TAS: "Taşkent", UBN: "Ulan Batur",
    GOH: "Grönland", MEX: "Meksiko City", MBJ: "Jamaika", SJO: "Kosta Rika", IPC: "Paskalya Adası",
  },
  el: {
    BER: "Βερολίνο", HAM: "Αμβούργο", MUC: "Μόναχο", FRA: "Φρανκφούρτη", CGN: "Κολωνία",
    DUS: "Ντίσελντορφ", STR: "Στουτγκάρδη", GWT: "Ζιλτ", HAJ: "Ανόβερο", NUE: "Νυρεμβέργη",
    LEJ: "Λειψία", DRS: "Δρέσδη", BRE: "Βρέμη", DTM: "Ντόρτμουντ", FKB: "Καρλσρούη", FMM: "Μέμινγκεν",
    VIE: "Βιέννη", SZG: "Σάλτσμπουργκ", INN: "Ίνσμπρουκ", ZRH: "Ζυρίχη", GVA: "Γενεύη", GRZ: "Γκρατς",
    LNZ: "Λιντς", BSL: "Βασιλεία", BTS: "Μπρατισλάβα", PMI: "Μαγιόρκα", IBZ: "Ίμπιζα",
    BCN: "Βαρκελώνη", MAD: "Μαδρίτη", VLC: "Βαλένθια", AGP: "Μάλαγα", SVQ: "Σεβίλλη", ALC: "Αλικάντε",
    TFS: "Τενερίφη", LPA: "Γκραν Κανάρια", ACE: "Λανθαρότε", FUE: "Φουερτεβεντούρα", LIS: "Λισαβόνα",
    OPO: "Πόρτο", FAO: "Φάρο", FNC: "Μαδέρα", PDL: "Αζόρες", CDG: "Παρίσι", NCE: "Νίκαια",
    MRS: "Μασσαλία", LYS: "Λυών", BOD: "Μπορντό", AJA: "Κορσική", LHR: "Λονδίνο", EDI: "Εδιμβούργο",
    MAN: "Μάντσεστερ", DUB: "Δουβλίνο", AMS: "Άμστερνταμ", BRU: "Βρυξέλλες", LUX: "Λουξεμβούργο",
    CPH: "Κοπεγχάγη", ARN: "Στοκχόλμη", GOT: "Γκέτεμποργκ", OSL: "Όσλο", BGO: "Μπέργκεν",
    TOS: "Τρόμσο", LYR: "Σβάλμπαρντ", HEL: "Ελσίνκι", RVN: "Ροβανιέμι", KEF: "Ρέικιαβικ",
    FAE: "Νήσοι Φερόες", TLL: "Ταλίν", RIX: "Ρίγα", VNO: "Βίλνιους", WAW: "Βαρσοβία", KRK: "Κρακοβία",
    GDN: "Γκντανσκ", PRG: "Πράγα", BUD: "Βουδαπέστη", OTP: "Βουκουρέστι", SOF: "Σόφια", VAR: "Βάρνα",
    FCO: "Ρώμη", MXP: "Μιλάνο", VCE: "Βενετία", NAP: "Νάπολη", FLR: "Φλωρεντία", BLQ: "Μπολόνια",
    PMO: "Παλέρμο", CTA: "Κατάνια", OLB: "Σαρδηνία", BRI: "Μπάρι", MLA: "Μάλτα", SPU: "Σπλιτ",
    DBV: "Ντουμπρόβνικ", ZAG: "Ζάγκρεμπ", LJU: "Λιουμπλιάνα", BEG: "Βελιγράδι", SJJ: "Σαράγεβο",
    TGD: "Ποντγκόριτσα", TIA: "Τίρανα", SKP: "Σκόπια", ATH: "Αθήνα", SKG: "Θεσσαλονίκη", HER: "Κρήτη",
    RHO: "Ρόδος", CFU: "Κέρκυρα", JTR: "Σαντορίνη", LCA: "Κύπρος", IST: "Κωνσταντινούπολη",
    AYT: "Αττάλεια", ADB: "Σμύρνη", BJV: "Αλικαρνασσός", TBS: "Τιφλίδα", EVN: "Ερεβάν", GYD: "Μπακού",
    RAK: "Μαρακές", AGA: "Αγκαντίρ", TUN: "Τύνιδα", DJE: "Τζέρμπα", CAI: "Κάιρο", HRG: "Χουργκάντα",
    TLV: "Τελ Αβίβ", AMM: "Αμμάν", BEY: "Βηρυτός", DXB: "Ντουμπάι", AUH: "Άμπου Ντάμπι", DOH: "Ντόχα",
    MCT: "Μουσκάτ", RUH: "Ριάντ", CPT: "Κέιπ Τάουν", JNB: "Γιοχάνεσμπουργκ", WDH: "Βίντχουκ",
    VFA: "Βικτώρια Φολς", NBO: "Ναϊρόμπι", MBA: "Μομπάσα", ZNZ: "Ζανζιβάρη", JRO: "Κιλιμάντζαρο",
    KGL: "Κιγκάλι", ADD: "Αντίς Αμπέμπα", ACC: "Άκρα", LOS: "Λάγκος", DSS: "Ντακάρ",
    SID: "Κάμπο Βέρντε", MRU: "Μαυρίκιος", SEZ: "Σεϋχέλλες", TNR: "Μαδαγασκάρη", BKK: "Μπανγκόκ",
    HKT: "Πουκέτ", USM: "Κο Σαμούι", CNX: "Τσιάνγκ Μάι", DPS: "Μπαλί", CGK: "Τζακάρτα",
    SIN: "Σιγκαπούρη", KUL: "Κουάλα Λουμπούρ", HAN: "Ανόι", SGN: "Χο Τσι Μινχ", DAD: "Ντα Νανγκ",
    MNL: "Μανίλα", CEB: "Σεμπού", HKG: "Χονγκ Κονγκ", TPE: "Ταϊπέι", HND: "Τόκιο", KIX: "Οσάκα",
    ICN: "Σεούλ", PEK: "Πεκίνο", PVG: "Σανγκάη", DEL: "Δελχί", BOM: "Μουμπάι", GOI: "Γκόα",
    CMB: "Κολόμπο", MLE: "Μαλδίβες", KTM: "Κατμαντού", ALA: "Αλμάτι", TAS: "Τασκένδη",
    UBN: "Ουλάν Μπατόρ", JFK: "Νέα Υόρκη", BOS: "Βοστώνη", IAD: "Ουάσινγκτον", MIA: "Μαϊάμι",
    MCO: "Ορλάντο", ORD: "Σικάγο", DEN: "Ντένβερ", LAX: "Λος Άντζελες", SFO: "Σαν Φρανσίσκο",
    LAS: "Λας Βέγκας", SEA: "Σιάτλ", HNL: "Χαβάη", ANC: "Αλάσκα", YYZ: "Τορόντο", YUL: "Μόντρεαλ",
    YVR: "Βανκούβερ", GOH: "Γροιλανδία", MEX: "Μέξικο Σίτι", CUN: "Κανκούν", HAV: "Αβάνα",
    PUJ: "Πούντα Κάνα", MBJ: "Τζαμάικα", BGI: "Μπαρμπάντος", SJO: "Κόστα Ρίκα", PTY: "Παναμάς",
    BOG: "Μπογκοτά", CTG: "Καρταχένα", LIM: "Λίμα", CUZ: "Κούσκο", UIO: "Κίτο", GPS: "Γκαλαπάγκος",
    GIG: "Ρίο ντε Τζανέιρο", GRU: "Σάο Πάολο", SSA: "Σαλβαδόρ", EZE: "Μπουένος Άιρες",
    USH: "Ουσουάια", SCL: "Σαντιάγο", IPC: "Νήσος του Πάσχα", MVD: "Μοντεβιδέο", LPB: "Λα Πας",
    SYD: "Σίδνεϊ", MEL: "Μελβούρνη", BNE: "Μπρισμπέιν", PER: "Περθ", CNS: "Κερνς", AKL: "Ώκλαντ",
    ZQN: "Κουίνσταουν", NAN: "Φίτζι", PPT: "Ταϊτή",
  },
  ja: {
    BER: "ベルリン", HAM: "ハンブルク", MUC: "ミュンヘン", FRA: "フランクフルト", CGN: "ケルン",
    DUS: "デュッセルドルフ", STR: "シュトゥットガルト", GWT: "ジルト島", HAJ: "ハノーファー",
    NUE: "ニュルンベルク", LEJ: "ライプツィヒ", DRS: "ドレスデン", BRE: "ブレーメン", DTM: "ドルトムント",
    FKB: "カールスルーエ", FMM: "メミンゲン", VIE: "ウィーン", SZG: "ザルツブルク", INN: "インスブルック",
    ZRH: "チューリッヒ", GVA: "ジュネーブ", GRZ: "グラーツ", LNZ: "リンツ", BSL: "バーゼル",
    BTS: "ブラチスラバ", PMI: "マヨルカ島", IBZ: "イビサ島", BCN: "バルセロナ", MAD: "マドリード",
    VLC: "バレンシア", AGP: "マラガ", SVQ: "セビリア", ALC: "アリカンテ", TFS: "テネリフェ島",
    LPA: "グラン・カナリア島", ACE: "ランサローテ島", FUE: "フエルテベントゥラ島", LIS: "リスボン",
    OPO: "ポルト", FAO: "ファロ", FNC: "マデイラ島", PDL: "アゾレス諸島", CDG: "パリ", NCE: "ニース",
    MRS: "マルセイユ", LYS: "リヨン", BOD: "ボルドー", AJA: "コルシカ島", LHR: "ロンドン",
    EDI: "エディンバラ", MAN: "マンチェスター", DUB: "ダブリン", AMS: "アムステルダム",
    BRU: "ブリュッセル", LUX: "ルクセンブルク", CPH: "コペンハーゲン", ARN: "ストックホルム",
    GOT: "ヨーテボリ", OSL: "オスロ", BGO: "ベルゲン", TOS: "トロムソ", LYR: "スヴァールバル",
    HEL: "ヘルシンキ", RVN: "ロヴァニエミ", KEF: "レイキャビク", FAE: "フェロー諸島", TLL: "タリン",
    RIX: "リガ", VNO: "ヴィリニュス", WAW: "ワルシャワ", KRK: "クラクフ", GDN: "グダニスク",
    PRG: "プラハ", BUD: "ブダペスト", OTP: "ブカレスト", SOF: "ソフィア", VAR: "ヴァルナ",
    FCO: "ローマ", MXP: "ミラノ", VCE: "ヴェネツィア", NAP: "ナポリ", FLR: "フィレンツェ",
    BLQ: "ボローニャ", PMO: "パレルモ", CTA: "カターニア", OLB: "サルデーニャ島", BRI: "バーリ",
    MLA: "マルタ", SPU: "スプリト", DBV: "ドゥブロヴニク", ZAG: "ザグレブ", LJU: "リュブリャナ",
    BEG: "ベオグラード", SJJ: "サラエボ", TGD: "ポドゴリツァ", TIA: "ティラナ", SKP: "スコピエ",
    ATH: "アテネ", SKG: "テッサロニキ", HER: "クレタ島", RHO: "ロドス島", CFU: "コルフ島",
    JTR: "サントリーニ島", LCA: "キプロス", IST: "イスタンブール", AYT: "アンタルヤ", ADB: "イズミル",
    BJV: "ボドルム", TBS: "トビリシ", EVN: "エレバン", GYD: "バクー", RAK: "マラケシュ",
    AGA: "アガディール", TUN: "チュニス", DJE: "ジェルバ島", CAI: "カイロ", HRG: "ハルガダ",
    TLV: "テルアビブ", AMM: "アンマン", BEY: "ベイルート", DXB: "ドバイ", AUH: "アブダビ",
    DOH: "ドーハ", MCT: "マスカット", RUH: "リヤド", CPT: "ケープタウン", JNB: "ヨハネスブルグ",
    WDH: "ウィントフック", VFA: "ビクトリアの滝", NBO: "ナイロビ", MBA: "モンバサ", ZNZ: "ザンジバル",
    JRO: "キリマンジャロ", KGL: "キガリ", ADD: "アディスアベバ", ACC: "アクラ", LOS: "ラゴス",
    DSS: "ダカール", SID: "カーボベルデ", MRU: "モーリシャス", SEZ: "セーシェル", TNR: "マダガスカル",
    BKK: "バンコク", HKT: "プーケット", USM: "サムイ島", CNX: "チェンマイ", DPS: "バリ島",
    CGK: "ジャカルタ", SIN: "シンガポール", KUL: "クアラルンプール", HAN: "ハノイ", SGN: "ホーチミン",
    DAD: "ダナン", MNL: "マニラ", CEB: "セブ", HKG: "香港", TPE: "台北", HND: "東京", KIX: "大阪",
    ICN: "ソウル", PEK: "北京", PVG: "上海", DEL: "デリー", BOM: "ムンバイ", GOI: "ゴア",
    CMB: "コロンボ", MLE: "モルディブ", KTM: "カトマンズ", ALA: "アルマトイ", TAS: "タシケント",
    UBN: "ウランバートル", JFK: "ニューヨーク", BOS: "ボストン", IAD: "ワシントン", MIA: "マイアミ",
    MCO: "オーランド", ORD: "シカゴ", DEN: "デンバー", LAX: "ロサンゼルス", SFO: "サンフランシスコ",
    LAS: "ラスベガス", SEA: "シアトル", HNL: "ハワイ", ANC: "アラスカ", YYZ: "トロント",
    YUL: "モントリオール", YVR: "バンクーバー", GOH: "グリーンランド", MEX: "メキシコシティ",
    CUN: "カンクン", HAV: "ハバナ", PUJ: "プンタカナ", MBJ: "ジャマイカ", BGI: "バルバドス",
    SJO: "コスタリカ", PTY: "パナマシティ", BOG: "ボゴタ", CTG: "カルタヘナ", LIM: "リマ", CUZ: "クスコ",
    UIO: "キト", GPS: "ガラパゴス", GIG: "リオデジャネイロ", GRU: "サンパウロ", SSA: "サルバドール",
    EZE: "ブエノスアイレス", USH: "ウシュアイア", SCL: "サンティアゴ", IPC: "イースター島",
    MVD: "モンテビデオ", LPB: "ラパス", SYD: "シドニー", MEL: "メルボルン", BNE: "ブリスベン",
    PER: "パース", CNS: "ケアンズ", AKL: "オークランド", ZQN: "クイーンズタウン", NAN: "フィジー",
    PPT: "タヒチ",
  },
};

/** Name des Ziels in der Video-Sprache. */
export function destName(d: Destination, lang: FlugLang): string {
  if (lang === "de") return d.name;
  return LOCAL[lang]?.[d.code] ?? EN[d.code] ?? d.name;
}

/** Alle Namen eines Ziels (für die Suche nach Wunschzielen aus den Kommentaren). */
export function allNames(d: Destination): string[] {
  const out = new Set([d.name, EN[d.code] ?? d.name]);
  for (const names of Object.values(LOCAL)) {
    const n = names?.[d.code];
    if (n) out.add(n);
  }
  return [...out];
}

const countryNames = new Map<string, Intl.DisplayNames | null>();

/** Ländername in der Video-Sprache, aus dem Browser (Intl). */
export function countryName(d: Destination, lang: FlugLang): string {
  if (!countryNames.has(lang)) {
    try {
      countryNames.set(lang, new Intl.DisplayNames([intlLocale(lang)], { type: "region" }));
    } catch {
      countryNames.set(lang, null);
    }
  }
  return countryNames.get(lang)?.of(d.cc) ?? d.country;
}

/**
 * Zellen der Fallblatt-Tafel: so viele, wie der längste Zielname der Sprache
 * braucht (mindestens 14, höchstens 18) — die Schrift passt sich an.
 */
export function boardCells(lang: FlugLang): number {
  let longest = 0;
  for (const d of destinations) {
    if (!d.originOnly) longest = Math.max(longest, Array.from(destName(d, lang)).length);
  }
  return Math.min(18, Math.max(14, longest));
}

/* -------------------------------------------------------------------------- */
/* Zahlen und Zeiten                                                          */
/* -------------------------------------------------------------------------- */

const unitFormats = new Map<string, Intl.NumberFormat>();

function unit(lang: FlugLang, u: string, display: "short" | "narrow" = "short") {
  const key = `${lang}:${u}:${display}`;
  let f = unitFormats.get(key);
  if (!f) {
    f = new Intl.NumberFormat(intlLocale(lang), { style: "unit", unit: u, unitDisplay: display, maximumFractionDigits: 0 });
    unitFormats.set(key, f);
  }
  return f;
}

export const formatKm = (km: number, lang: FlugLang) => unit(lang, "kilometer").format(km);

/** „≈ 10 Std. 55 Min.“ / „≈ 10 hr 55 min“ / „≈ 10時間55分“ */
export function formatDuration(minutes: number, lang: FlugLang): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const parts = [];
  if (h) parts.push(unit(lang, "hour").format(h));
  if (m || !h) parts.push(unit(lang, "minute").format(m));
  return lang === "ja" ? `≈${parts.join("").replace(/s/g, "")}` : `≈ ${parts.join(" ")}`;
}

/** Kompakt fürs Ticket: „10:55 h“. */
export function formatDurationShort(minutes: number, lang: FlugLang): string {
  const clock = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  return lang === "ja" ? clock : `${clock} h`;
}

export function formatDate(ms: number, lang: FlugLang): string {
  return new Intl.DateTimeFormat(intlLocale(lang), { day: "2-digit", month: "2-digit" }).format(ms);
}
