/**
 * Ziele der Flug-Challenge (/flug): „Wir kaufen diese Woche für so viel ein,
 * wie der Flug nach … kostet.“
 *
 * Ausgelost wird ein Flughafen mit Linienflügen ab Deutschland, Österreich
 * oder der Schweiz. Die Koordinaten sind die des Flughafens selbst — dort
 * rastet der Globus ein, und dort landet am Ende das Flugzeug.
 *
 *  - `code`     IATA-Code des Flughafens, zugleich eindeutige ID (Verlauf)
 *  - `name`     deutscher Name auf Tafel und Überschrift (andere Sprachen:
 *                `i18n.ts`)
 *  - `airport`  Name des Flughafens (Ticket, Ankunft)
 *  - `country`  deutscher Ländername; `cc` der ISO-Code dazu — daraus macht
 *                `Intl` den Namen in jeder Video-Sprache
 *  - `group`    Gruppe im Abflug-Menü
 *  - `originOnly`  nur als Abflughafen, nie als Ziel (kaum Flüge dorthin)
 */

export type DestinationGroup =
  | "de"
  | "dach"
  | "europa"
  | "nahost"
  | "afrika"
  | "asien"
  | "nordamerika"
  | "lateinamerika"
  | "ozeanien";

export interface Destination {
  code: string;
  name: string;
  airport: string;
  country: string;
  cc: string;
  lat: number;
  lon: number;
  group: DestinationGroup;
  originOnly?: true;
}

type Row = [code: string, name: string, airport: string, country: string, lat: number, lon: number];

/** ISO-3166-Codes der Länder in der Liste. */
const COUNTRY_CODES: Record<string, string> = {
  Deutschland: "DE", Österreich: "AT", Schweiz: "CH", Slowakei: "SK", Spanien: "ES", Portugal: "PT",
  Frankreich: "FR", Großbritannien: "GB", Irland: "IE", Niederlande: "NL", Belgien: "BE",
  Luxemburg: "LU", Dänemark: "DK", Schweden: "SE", Norwegen: "NO", Finnland: "FI", Island: "IS",
  Estland: "EE", Lettland: "LV", Litauen: "LT", Polen: "PL", Tschechien: "CZ", Ungarn: "HU",
  Rumänien: "RO", Bulgarien: "BG", Italien: "IT", Malta: "MT", Kroatien: "HR", Slowenien: "SI",
  Serbien: "RS", "Bosnien und Herzegowina": "BA", Montenegro: "ME", Albanien: "AL",
  Nordmazedonien: "MK", Griechenland: "GR", Zypern: "CY", Türkei: "TR", Georgien: "GE",
  Armenien: "AM", Aserbaidschan: "AZ", Marokko: "MA", Tunesien: "TN", Ägypten: "EG", Israel: "IL",
  Jordanien: "JO", Libanon: "LB", "Vereinigte Arabische Emirate": "AE", Katar: "QA", Oman: "OM",
  "Saudi-Arabien": "SA", Südafrika: "ZA", Namibia: "NA", Simbabwe: "ZW", Kenia: "KE", Tansania: "TZ",
  Ruanda: "RW", Äthiopien: "ET", Ghana: "GH", Nigeria: "NG", Senegal: "SN", "Kap Verde": "CV",
  Mauritius: "MU", Seychellen: "SC", Madagaskar: "MG", Thailand: "TH", Indonesien: "ID",
  Singapur: "SG", Malaysia: "MY", Vietnam: "VN", Philippinen: "PH", China: "CN", Taiwan: "TW",
  Japan: "JP", Südkorea: "KR", Indien: "IN", "Sri Lanka": "LK", Malediven: "MV", Nepal: "NP",
  Kasachstan: "KZ", Usbekistan: "UZ", Mongolei: "MN", USA: "US", Kanada: "CA", Grönland: "GL",
  Mexiko: "MX", Kuba: "CU", "Dominikanische Republik": "DO", Jamaika: "JM", Barbados: "BB",
  "Costa Rica": "CR", Panama: "PA", Kolumbien: "CO", Peru: "PE", Ecuador: "EC", Brasilien: "BR",
  Argentinien: "AR", Chile: "CL", Uruguay: "UY", Bolivien: "BO", Australien: "AU", Neuseeland: "NZ",
  Fidschi: "FJ", "Französisch-Polynesien": "PF",
};

const group = (g: DestinationGroup, rows: Row[], originOnly?: true): Destination[] =>
  rows.map(([code, name, airport, country, lat, lon]) => ({
    code,
    name,
    airport,
    country,
    cc: COUNTRY_CODES[country] ?? "ZZ",
    lat,
    lon,
    group: g,
    ...(originOnly ? { originOnly } : {}),
  }));

export const destinations: Destination[] = [
  ...group("de", [
    ["BER", "Berlin", "Berlin Brandenburg", "Deutschland", 52.366, 13.503],
    ["HAM", "Hamburg", "Hamburg Airport", "Deutschland", 53.63, 9.988],
    ["MUC", "München", "Franz Josef Strauß", "Deutschland", 48.354, 11.786],
    ["FRA", "Frankfurt", "Frankfurt am Main", "Deutschland", 50.033, 8.57],
    ["CGN", "Köln", "Köln/Bonn", "Deutschland", 50.866, 7.143],
    ["DUS", "Düsseldorf", "Düsseldorf Airport", "Deutschland", 51.289, 6.767],
    ["STR", "Stuttgart", "Stuttgart Airport", "Deutschland", 48.69, 9.222],
    ["GWT", "Sylt", "Sylt/Westerland", "Deutschland", 54.913, 8.34],
  ]),
  ...group(
    "de",
    [
      ["HAJ", "Hannover", "Hannover Airport", "Deutschland", 52.461, 9.685],
      ["NUE", "Nürnberg", "Albrecht Dürer", "Deutschland", 49.499, 11.078],
      ["LEJ", "Leipzig", "Leipzig/Halle", "Deutschland", 51.424, 12.236],
      ["DRS", "Dresden", "Dresden Airport", "Deutschland", 51.134, 13.768],
      ["BRE", "Bremen", "Hans Koschnick", "Deutschland", 53.047, 8.787],
      ["DTM", "Dortmund", "Dortmund Airport", "Deutschland", 51.518, 7.612],
      ["FKB", "Karlsruhe", "Karlsruhe/Baden-Baden", "Deutschland", 48.779, 8.08],
      ["FMM", "Memmingen", "Allgäu Airport", "Deutschland", 47.989, 10.24],
    ],
    true,
  ),
  ...group("dach", [
    ["VIE", "Wien", "Wien-Schwechat", "Österreich", 48.11, 16.57],
    ["SZG", "Salzburg", "W. A. Mozart", "Österreich", 47.793, 13.004],
    ["INN", "Innsbruck", "Innsbruck Airport", "Österreich", 47.26, 11.344],
    ["ZRH", "Zürich", "Zürich Kloten", "Schweiz", 47.458, 8.548],
    ["GVA", "Genf", "Genève Aéroport", "Schweiz", 46.238, 6.109],
  ]),
  ...group(
    "dach",
    [
      ["GRZ", "Graz", "Graz Airport", "Österreich", 46.991, 15.44],
      ["LNZ", "Linz", "Blue Danube", "Österreich", 48.233, 14.188],
      ["BSL", "Basel", "EuroAirport", "Schweiz", 47.59, 7.529],
    ],
    true,
  ),
  // Heimatflughafen der slowakischen Ausgabe; auch als Ziel erreichbar
  ...group("europa", [["BTS", "Bratislava", "M. R. Štefánik", "Slowakei", 48.17, 17.212]]),
  ...group("europa", [
    // Spanien & Portugal
    ["PMI", "Mallorca", "Palma de Mallorca", "Spanien", 39.552, 2.739],
    ["IBZ", "Ibiza", "Ibiza Airport", "Spanien", 38.873, 1.373],
    ["BCN", "Barcelona", "El Prat", "Spanien", 41.297, 2.078],
    ["MAD", "Madrid", "Barajas", "Spanien", 40.472, -3.561],
    ["VLC", "Valencia", "Valencia Airport", "Spanien", 39.489, -0.482],
    ["AGP", "Málaga", "Costa del Sol", "Spanien", 36.675, -4.499],
    ["SVQ", "Sevilla", "San Pablo", "Spanien", 37.418, -5.893],
    ["ALC", "Alicante", "Alicante-Elche", "Spanien", 38.282, -0.558],
    ["TFS", "Teneriffa", "Teneriffa Süd", "Spanien", 28.044, -16.572],
    ["LPA", "Gran Canaria", "Gran Canaria Airport", "Spanien", 27.932, -15.387],
    ["ACE", "Lanzarote", "César Manrique", "Spanien", 28.946, -13.605],
    ["FUE", "Fuerteventura", "Fuerteventura Airport", "Spanien", 28.453, -13.864],
    ["LIS", "Lissabon", "Humberto Delgado", "Portugal", 38.774, -9.134],
    ["OPO", "Porto", "Francisco Sá Carneiro", "Portugal", 41.248, -8.681],
    ["FAO", "Faro", "Gago Coutinho", "Portugal", 37.014, -7.966],
    ["FNC", "Madeira", "Cristiano Ronaldo", "Portugal", 32.698, -16.774],
    ["PDL", "Azoren", "Ponta Delgada", "Portugal", 37.742, -25.698],
    // Frankreich, Benelux, Britische Inseln
    ["CDG", "Paris", "Charles de Gaulle", "Frankreich", 49.01, 2.548],
    ["NCE", "Nizza", "Côte d’Azur", "Frankreich", 43.658, 7.216],
    ["MRS", "Marseille", "Marseille Provence", "Frankreich", 43.437, 5.215],
    ["LYS", "Lyon", "Saint-Exupéry", "Frankreich", 45.726, 5.091],
    ["BOD", "Bordeaux", "Mérignac", "Frankreich", 44.828, -0.715],
    ["AJA", "Korsika", "Ajaccio", "Frankreich", 41.924, 8.802],
    ["LHR", "London", "Heathrow", "Großbritannien", 51.47, -0.454],
    ["EDI", "Edinburgh", "Edinburgh Airport", "Großbritannien", 55.95, -3.373],
    ["MAN", "Manchester", "Manchester Airport", "Großbritannien", 53.354, -2.275],
    ["DUB", "Dublin", "Dublin Airport", "Irland", 53.421, -6.27],
    ["AMS", "Amsterdam", "Schiphol", "Niederlande", 52.31, 4.768],
    ["BRU", "Brüssel", "Zaventem", "Belgien", 50.901, 4.484],
    ["LUX", "Luxemburg", "Findel", "Luxemburg", 49.627, 6.204],
    // Norden
    ["CPH", "Kopenhagen", "Kastrup", "Dänemark", 55.618, 12.656],
    ["ARN", "Stockholm", "Arlanda", "Schweden", 59.652, 17.919],
    ["GOT", "Göteborg", "Landvetter", "Schweden", 57.668, 12.292],
    ["OSL", "Oslo", "Gardermoen", "Norwegen", 60.194, 11.1],
    ["BGO", "Bergen", "Flesland", "Norwegen", 60.293, 5.218],
    ["TOS", "Tromsø", "Langnes", "Norwegen", 69.683, 18.919],
    ["LYR", "Spitzbergen", "Longyearbyen", "Norwegen", 78.246, 15.466],
    ["HEL", "Helsinki", "Helsinki-Vantaa", "Finnland", 60.317, 24.963],
    ["RVN", "Rovaniemi", "Rovaniemi Airport", "Finnland", 66.565, 25.83],
    ["KEF", "Reykjavík", "Keflavík", "Island", 63.985, -22.606],
    ["FAE", "Färöer", "Vágar", "Dänemark", 62.064, -7.277],
    // Baltikum & Osteuropa
    ["TLL", "Tallinn", "Lennart Meri", "Estland", 59.413, 24.833],
    ["RIX", "Riga", "Riga Airport", "Lettland", 56.924, 23.971],
    ["VNO", "Vilnius", "Vilnius Airport", "Litauen", 54.634, 25.288],
    ["WAW", "Warschau", "Chopin", "Polen", 52.166, 20.967],
    ["KRK", "Krakau", "Johannes Paul II.", "Polen", 50.078, 19.785],
    ["GDN", "Danzig", "Lech Wałęsa", "Polen", 54.378, 18.466],
    ["PRG", "Prag", "Václav Havel", "Tschechien", 50.101, 14.26],
    ["BUD", "Budapest", "Ferenc Liszt", "Ungarn", 47.437, 19.255],
    ["OTP", "Bukarest", "Henri Coandă", "Rumänien", 44.571, 26.085],
    ["SOF", "Sofia", "Sofia Airport", "Bulgarien", 42.695, 23.406],
    ["VAR", "Varna", "Varna Airport", "Bulgarien", 43.232, 27.825],
    // Italien & Malta
    ["FCO", "Rom", "Fiumicino", "Italien", 41.8, 12.239],
    ["MXP", "Mailand", "Malpensa", "Italien", 45.63, 8.723],
    ["VCE", "Venedig", "Marco Polo", "Italien", 45.505, 12.352],
    ["NAP", "Neapel", "Capodichino", "Italien", 40.886, 14.291],
    ["FLR", "Florenz", "Peretola", "Italien", 43.81, 11.205],
    ["BLQ", "Bologna", "Guglielmo Marconi", "Italien", 44.535, 11.289],
    ["PMO", "Palermo", "Falcone-Borsellino", "Italien", 38.176, 13.091],
    ["CTA", "Catania", "Fontanarossa", "Italien", 37.467, 15.066],
    ["OLB", "Sardinien", "Olbia Costa Smeralda", "Italien", 40.899, 9.518],
    ["BRI", "Bari", "Karol Wojtyła", "Italien", 41.139, 16.761],
    ["MLA", "Malta", "Malta International", "Malta", 35.857, 14.477],
    // Balkan & Griechenland
    ["SPU", "Split", "Split Airport", "Kroatien", 43.539, 16.298],
    ["DBV", "Dubrovnik", "Dubrovnik Airport", "Kroatien", 42.561, 18.268],
    ["ZAG", "Zagreb", "Franjo Tuđman", "Kroatien", 45.743, 16.069],
    ["LJU", "Ljubljana", "Jože Pučnik", "Slowenien", 46.224, 14.458],
    ["BEG", "Belgrad", "Nikola Tesla", "Serbien", 44.818, 20.309],
    ["SJJ", "Sarajevo", "Sarajevo Airport", "Bosnien und Herzegowina", 43.825, 18.331],
    ["TGD", "Podgorica", "Podgorica Airport", "Montenegro", 42.359, 19.252],
    ["TIA", "Tirana", "Mutter Teresa", "Albanien", 41.415, 19.721],
    ["SKP", "Skopje", "Skopje Airport", "Nordmazedonien", 41.962, 21.621],
    ["ATH", "Athen", "Eleftherios Venizelos", "Griechenland", 37.936, 23.947],
    ["SKG", "Thessaloniki", "Makedonia", "Griechenland", 40.52, 22.971],
    ["HER", "Kreta", "Heraklion", "Griechenland", 35.339, 25.18],
    ["RHO", "Rhodos", "Diagoras", "Griechenland", 36.405, 28.086],
    ["CFU", "Korfu", "Ioannis Kapodistrias", "Griechenland", 39.602, 19.912],
    ["JTR", "Santorini", "Santorini Airport", "Griechenland", 36.399, 25.479],
    ["LCA", "Zypern", "Larnaka", "Zypern", 34.875, 33.625],
    // Türkei & Kaukasus
    ["IST", "Istanbul", "Istanbul Airport", "Türkei", 41.262, 28.742],
    ["AYT", "Antalya", "Antalya Airport", "Türkei", 36.899, 30.8],
    ["ADB", "Izmir", "Adnan Menderes", "Türkei", 38.292, 27.157],
    ["BJV", "Bodrum", "Milas-Bodrum", "Türkei", 37.251, 27.664],
    ["TBS", "Tiflis", "Tbilisi International", "Georgien", 41.669, 44.955],
    ["EVN", "Jerewan", "Swartnoz", "Armenien", 40.147, 44.396],
    ["GYD", "Baku", "Heydar Aliyev", "Aserbaidschan", 40.467, 50.047],
  ]),
  ...group("nahost", [
    ["RAK", "Marrakesch", "Menara", "Marokko", 31.607, -8.036],
    ["AGA", "Agadir", "Al Massira", "Marokko", 30.325, -9.413],
    ["TUN", "Tunis", "Tunis-Karthago", "Tunesien", 36.851, 10.227],
    ["DJE", "Djerba", "Djerba-Zarzis", "Tunesien", 33.875, 10.776],
    ["CAI", "Kairo", "Cairo International", "Ägypten", 30.122, 31.406],
    ["HRG", "Hurghada", "Hurghada Airport", "Ägypten", 27.178, 33.799],
    ["TLV", "Tel Aviv", "Ben Gurion", "Israel", 32.011, 34.887],
    ["AMM", "Amman", "Queen Alia", "Jordanien", 31.723, 35.993],
    ["BEY", "Beirut", "Rafic Hariri", "Libanon", 33.821, 35.488],
    ["DXB", "Dubai", "Dubai International", "Vereinigte Arabische Emirate", 25.253, 55.364],
    ["AUH", "Abu Dhabi", "Zayed International", "Vereinigte Arabische Emirate", 24.433, 54.651],
    ["DOH", "Doha", "Hamad International", "Katar", 25.273, 51.608],
    ["MCT", "Maskat", "Muscat International", "Oman", 23.593, 58.284],
    ["RUH", "Riad", "King Khalid", "Saudi-Arabien", 24.958, 46.699],
  ]),
  ...group("afrika", [
    ["CPT", "Kapstadt", "Cape Town International", "Südafrika", -33.965, 18.602],
    ["JNB", "Johannesburg", "O. R. Tambo", "Südafrika", -26.134, 28.242],
    ["WDH", "Windhoek", "Hosea Kutako", "Namibia", -22.48, 17.471],
    ["VFA", "Victoriafälle", "Victoria Falls Airport", "Simbabwe", -18.096, 25.839],
    ["NBO", "Nairobi", "Jomo Kenyatta", "Kenia", -1.319, 36.928],
    ["MBA", "Mombasa", "Moi International", "Kenia", -4.035, 39.594],
    ["ZNZ", "Sansibar", "Abeid Amani Karume", "Tansania", -6.222, 39.225],
    ["JRO", "Kilimandscharo", "Kilimanjaro International", "Tansania", -3.429, 37.075],
    ["KGL", "Kigali", "Kigali International", "Ruanda", -1.969, 30.139],
    ["ADD", "Addis Abeba", "Bole", "Äthiopien", 8.978, 38.799],
    ["ACC", "Accra", "Kotoka", "Ghana", 5.605, -0.167],
    ["LOS", "Lagos", "Murtala Muhammed", "Nigeria", 6.577, 3.321],
    ["DSS", "Dakar", "Blaise Diagne", "Senegal", 14.67, -17.073],
    ["SID", "Kapverden", "Amílcar Cabral", "Kap Verde", 16.741, -22.949],
    ["MRU", "Mauritius", "Sir Seewoosagur Ramgoolam", "Mauritius", -20.43, 57.683],
    ["SEZ", "Seychellen", "Seychelles International", "Seychellen", -4.674, 55.522],
    ["TNR", "Madagaskar", "Ivato", "Madagaskar", -18.797, 47.479],
  ]),
  ...group("asien", [
    ["BKK", "Bangkok", "Suvarnabhumi", "Thailand", 13.69, 100.75],
    ["HKT", "Phuket", "Phuket International", "Thailand", 8.113, 98.317],
    ["USM", "Koh Samui", "Samui Airport", "Thailand", 9.548, 100.062],
    ["CNX", "Chiang Mai", "Chiang Mai International", "Thailand", 18.767, 98.963],
    ["DPS", "Bali", "Ngurah Rai", "Indonesien", -8.748, 115.167],
    ["CGK", "Jakarta", "Soekarno-Hatta", "Indonesien", -6.126, 106.656],
    ["SIN", "Singapur", "Changi", "Singapur", 1.364, 103.991],
    ["KUL", "Kuala Lumpur", "KLIA", "Malaysia", 2.746, 101.71],
    ["HAN", "Hanoi", "Nội Bài", "Vietnam", 21.221, 105.807],
    ["SGN", "Ho-Chi-Minh", "Tân Sơn Nhất", "Vietnam", 10.819, 106.652],
    ["DAD", "Da Nang", "Da Nang International", "Vietnam", 16.044, 108.199],
    ["MNL", "Manila", "Ninoy Aquino", "Philippinen", 14.509, 121.02],
    ["CEB", "Cebu", "Mactan-Cebu", "Philippinen", 10.307, 123.979],
    ["HKG", "Hongkong", "Hong Kong International", "China", 22.308, 113.918],
    ["TPE", "Taipeh", "Taoyuan", "Taiwan", 25.08, 121.232],
    ["HND", "Tokio", "Haneda", "Japan", 35.549, 139.78],
    ["KIX", "Osaka", "Kansai", "Japan", 34.427, 135.244],
    ["ICN", "Seoul", "Incheon", "Südkorea", 37.46, 126.441],
    ["PEK", "Peking", "Beijing Capital", "China", 40.08, 116.585],
    ["PVG", "Shanghai", "Pudong", "China", 31.144, 121.808],
    ["DEL", "Delhi", "Indira Gandhi", "Indien", 28.556, 77.1],
    ["BOM", "Mumbai", "Chhatrapati Shivaji", "Indien", 19.09, 72.866],
    ["GOI", "Goa", "Dabolim", "Indien", 15.381, 73.831],
    ["CMB", "Colombo", "Bandaranaike", "Sri Lanka", 7.18, 79.884],
    ["MLE", "Malediven", "Velana", "Malediven", 4.192, 73.529],
    ["KTM", "Kathmandu", "Tribhuvan", "Nepal", 27.697, 85.359],
    ["ALA", "Almaty", "Almaty International", "Kasachstan", 43.352, 77.04],
    ["TAS", "Taschkent", "Islam Karimov", "Usbekistan", 41.258, 69.281],
    ["UBN", "Ulaanbaatar", "Chinggis Khaan", "Mongolei", 47.647, 106.819],
  ]),
  ...group("nordamerika", [
    ["JFK", "New York", "John F. Kennedy", "USA", 40.641, -73.778],
    ["BOS", "Boston", "Logan", "USA", 42.366, -71.01],
    ["IAD", "Washington", "Dulles", "USA", 38.953, -77.456],
    ["MIA", "Miami", "Miami International", "USA", 25.795, -80.287],
    ["MCO", "Orlando", "Orlando International", "USA", 28.431, -81.308],
    ["ORD", "Chicago", "O’Hare", "USA", 41.974, -87.907],
    ["DEN", "Denver", "Denver International", "USA", 39.856, -104.674],
    ["LAX", "Los Angeles", "LAX", "USA", 33.942, -118.408],
    ["SFO", "San Francisco", "SFO", "USA", 37.621, -122.379],
    ["LAS", "Las Vegas", "Harry Reid", "USA", 36.084, -115.154],
    ["SEA", "Seattle", "Seattle-Tacoma", "USA", 47.45, -122.309],
    ["HNL", "Hawaii", "Daniel K. Inouye", "USA", 21.319, -157.922],
    ["ANC", "Alaska", "Ted Stevens Anchorage", "USA", 61.174, -149.996],
    ["YYZ", "Toronto", "Pearson", "Kanada", 43.678, -79.625],
    ["YUL", "Montreal", "Trudeau", "Kanada", 45.47, -73.741],
    ["YVR", "Vancouver", "Vancouver International", "Kanada", 49.195, -123.184],
    ["GOH", "Grönland", "Nuuk", "Grönland", 64.191, -51.678],
  ]),
  ...group("lateinamerika", [
    ["MEX", "Mexiko-Stadt", "Benito Juárez", "Mexiko", 19.436, -99.072],
    ["CUN", "Cancún", "Cancún International", "Mexiko", 21.037, -86.877],
    ["HAV", "Havanna", "José Martí", "Kuba", 22.989, -82.409],
    ["PUJ", "Punta Cana", "Punta Cana International", "Dominikanische Republik", 18.567, -68.363],
    ["MBJ", "Jamaika", "Sangster, Montego Bay", "Jamaika", 18.504, -77.913],
    ["BGI", "Barbados", "Grantley Adams", "Barbados", 13.075, -59.492],
    ["SJO", "Costa Rica", "Juan Santamaría", "Costa Rica", 9.994, -84.209],
    ["PTY", "Panama-Stadt", "Tocumen", "Panama", 9.071, -79.383],
    ["BOG", "Bogotá", "El Dorado", "Kolumbien", 4.702, -74.147],
    ["CTG", "Cartagena", "Rafael Núñez", "Kolumbien", 10.442, -75.513],
    ["LIM", "Lima", "Jorge Chávez", "Peru", -12.022, -77.114],
    ["CUZ", "Cusco", "Velasco Astete", "Peru", -13.536, -71.939],
    ["UIO", "Quito", "Mariscal Sucre", "Ecuador", -0.129, -78.358],
    ["GPS", "Galápagos", "Seymour, Baltra", "Ecuador", -0.454, -90.266],
    ["GIG", "Rio de Janeiro", "Galeão", "Brasilien", -22.81, -43.251],
    ["GRU", "São Paulo", "Guarulhos", "Brasilien", -23.436, -46.473],
    ["SSA", "Salvador", "Salvador Bahia", "Brasilien", -12.909, -38.322],
    ["EZE", "Buenos Aires", "Ezeiza", "Argentinien", -34.822, -58.536],
    ["USH", "Ushuaia", "Malvinas Argentinas", "Argentinien", -54.843, -68.296],
    ["SCL", "Santiago", "Arturo Merino Benítez", "Chile", -33.393, -70.786],
    ["IPC", "Osterinsel", "Mataveri", "Chile", -27.165, -109.422],
    ["MVD", "Montevideo", "Carrasco", "Uruguay", -34.838, -56.031],
    ["LPB", "La Paz", "El Alto", "Bolivien", -16.513, -68.192],
  ]),
  ...group("ozeanien", [
    ["SYD", "Sydney", "Kingsford Smith", "Australien", -33.946, 151.177],
    ["MEL", "Melbourne", "Tullamarine", "Australien", -37.669, 144.841],
    ["BNE", "Brisbane", "Brisbane Airport", "Australien", -27.384, 153.117],
    ["PER", "Perth", "Perth Airport", "Australien", -31.94, 115.967],
    ["CNS", "Cairns", "Cairns Airport", "Australien", -16.886, 145.755],
    ["AKL", "Auckland", "Auckland Airport", "Neuseeland", -37.008, 174.792],
    ["ZQN", "Queenstown", "Queenstown Airport", "Neuseeland", -45.021, 168.739],
    ["NAN", "Fidschi", "Nadi International", "Fidschi", -17.755, 177.443],
    ["PPT", "Tahiti", "Faa’a", "Französisch-Polynesien", -17.553, -149.607],
  ]),
];

export const destinationByCode: Record<string, Destination> = Object.fromEntries(
  destinations.map((d) => [d.code, d]),
);

/**
 * Land, das beim Landen aufleuchtet (Name wie in Natural Earth). Normalerweise
 * findet der Globus es selbst über den nächsten Landpunkt — nur Ziele direkt
 * an einer Grenze oder auf zu kleinen Inseln stehen hier.
 */
export const highlightCountry: Record<string, string> = {
  DBV: "Croatia",
  TGD: "Montenegro",
  VFA: "Zimbabwe",
  LCA: "Cyprus",
  SIN: "Singapore",
  BSL: "Switzerland",
};

/* -------------------------------------------------------------------------- */
/* Strecke                                                                    */
/* -------------------------------------------------------------------------- */

const EARTH_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Großkreis-Entfernung in km. */
export function distanceKm(a: Destination, b: Destination): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Geschätzte Flugzeit eines Direktflugs in Minuten: Reisegeschwindigkeit
 * ~830 km/h plus eine halbe Stunde für Rollen, Steig- und Sinkflug — auf
 * 5 Minuten gerundet. Für das Video genügt „ca.“.
 */
export function flightMinutes(km: number): number {
  return Math.max(45, Math.round(((km / 830) * 60 + 30) / 5) * 5);
}

/** Unter dieser Entfernung gibt es praktisch keine Linienflüge (Berlin–Hamburg). */
export const MIN_FLIGHT_KM = 350;

export type RangeId = "short" | "medium" | "long";

export const ranges: Array<{ id: RangeId; maxKm: number }> = [
  { id: "short", maxKm: 1500 },
  { id: "medium", maxKm: 4500 },
  { id: "long", maxKm: Infinity },
];

export function rangeOf(km: number): RangeId {
  return ranges.find((r) => km <= r.maxKm)!.id;
}

/** Für die Suche: ohne Groß-/Kleinschreibung und Akzente. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .toLowerCase()
    .trim();
}

/**
 * Wunschziel suchen: Name (in allen Sprachen, siehe `names`), Flughafen,
 * Code, Land. Treffer am Wortanfang zuerst.
 */
export function searchDestinations(
  query: string,
  pool: Destination[],
  names: (d: Destination) => string[] = (d) => [d.name],
  country: (d: Destination) => string = (d) => d.country,
): Destination[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const scored: Array<[number, Destination]> = [];
  for (const d of pool) {
    const n = names(d).map(normalizeSearch);
    const airport = normalizeSearch(d.airport);
    const land = [country(d), d.country].map(normalizeSearch);
    const score = n.some((x) => x.startsWith(q))
      ? 0
      : normalizeSearch(d.code) === q || airport.startsWith(q)
        ? 1
        : land.some((x) => x.startsWith(q))
          ? 2
          : [...n, airport, ...land].some((x) => x.includes(q))
            ? 3
            : -1;
    if (score >= 0) scored.push([score, d]);
  }
  return scored.sort((x, y) => x[0] - y[0] || x[1].name.localeCompare(y[1].name, "de")).map(([, d]) => d);
}
