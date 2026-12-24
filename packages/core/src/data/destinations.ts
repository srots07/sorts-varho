import type { Place, Zone } from "../engine/types";

export type Terrain = "mountain" | "forest" | "coast" | "river" | "lake" | "desert" | "snow" | "city";

export interface Destination {
  name: string;
  state: string;
  lat: number;
  lng: number;
  zone: Zone;
  terrain: Terrain[];
  food: string[];
  aliases?: string[];
  nearby?: string[];
  places?: Place[];
}

/** Typical months (Jan..Dec): G good, C travel with caution, A consider other dates. */
export const ZONE_MONTHS: Record<Zone, string> = {
  plains: "GGGCAACCCGGG",
  coast: "GGGCCAACCGGG",
  hills: "GGGGGCCCCGGG",
  himalaya: "CCCGGGAACGGC",
  highdesert: "AAACGGGGGCAA",
  desert: "GGCAAACCCGGG",
  island: "GGGGCAAACCGG",
  northeast: "GGGGCAAACGGG",
};

export const SEASON_NOTE: Record<Zone, string> = {
  plains: "Summers (April–June) are very hot; monsoon brings heavy rain.",
  coast: "Monsoon (June–September) brings rough sea and heavy rain.",
  hills: "Monsoon brings rain, mist and slippery ghat roads. Winter nights are cold.",
  himalaya: "Monsoon landslides and winter snow can close roads.",
  highdesert: "Passes are usually snowbound in winter. Summer is the road season.",
  desert: "Extreme heat from April to June.",
  island: "Monsoon can cancel ferries and water activities.",
  northeast: "Very heavy rain from June to September.",
};

const p = (name: string, lat: number, lng: number, kind: string, minutes: number, fee?: number, open = 540, close = 1080): Place =>
  ({ name, lat, lng, kind, minutes, fee, open, close });

const d = (name: string, state: string, lat: number, lng: number, zone: Zone, terrain: string, food: string, extra: Partial<Destination> = {}): Destination =>
  ({ name, state, lat, lng, zone, terrain: terrain.split(" ") as Terrain[], food: food.split(", "), ...extra });

export const DESTINATIONS: Destination[] = [
  d("Ooty", "Tamil Nadu", 11.4102, 76.695, "hills", "mountain forest lake",
    "Nilgiri tea, Ooty varkey, Homemade chocolates, South Indian meals, Fresh Nilgiri vegetables", {
      aliases: ["udhagamandalam", "ootacamund"],
      nearby: ["Coonoor", "Kotagiri", "Pykara", "Mudumalai"],
      places: [
        p("Government Botanical Garden", 11.4186, 76.7112, "Garden", 90, 50, 420, 1080),
        p("Government Rose Garden", 11.4049, 76.708, "Garden", 60, 50, 510, 1080),
        p("Ooty Lake and Boat House", 11.406, 76.687, "Lake, boating", 90, 30, 540, 1080),
        p("Doddabetta Peak", 11.4013, 76.7354, "Viewpoint", 60, 10, 480, 1020),
        p("Tea Museum and Factory", 11.4228, 76.7191, "Tea experience", 45, 30, 540, 1080),
        p("Pine Forest", 11.4316, 76.6349, "Nature walk", 45, 20),
        p("Pykara Lake and Falls", 11.4668, 76.6014, "Lake and waterfall", 90, 20, 540, 1020),
        p("Sim's Park, Coonoor", 11.3566, 76.8078, "Garden", 75, 50, 510, 1080),
        p("Dolphin's Nose, Coonoor", 11.3347, 76.8397, "Viewpoint", 45, 20, 540, 1020),
        p("Lamb's Rock, Coonoor", 11.3476, 76.8215, "Viewpoint", 40, 20, 540, 1020),
        p("Kodanad View Point, Kotagiri", 11.522, 76.916, "Viewpoint", 45, undefined, 540, 1020),
      ],
    }),
  d("Coorg", "Karnataka", 12.4218, 75.7397, "hills", "mountain forest river",
    "Pandi curry, Akki roti, Filter coffee, Bamboo shoot curry", {
      aliases: ["madikeri", "kodagu"], nearby: ["Kushalnagar", "Talacauvery"],
      places: [
        p("Abbey Falls", 12.4574, 75.7189, "Waterfall", 60, 15, 540, 1020),
        p("Raja's Seat", 12.4142, 75.7348, "Viewpoint", 45, 20, 360, 1200),
        p("Madikeri Fort", 12.4203, 75.7386, "Heritage", 45, 0, 600, 1050),
        p("Namdroling Golden Temple", 12.4296, 75.9675, "Monastery", 90, 0),
        p("Dubare Elephant Camp", 12.3694, 75.9049, "Wildlife, rafting nearby", 120, 100, 540, 1020),
      ],
    }),
  d("Munnar", "Kerala", 10.0889, 77.0595, "hills", "mountain forest lake", "Kerala meals, Appam and stew, Tea, Puttu and kadala", {
    nearby: ["Marayoor", "Thekkady"],
    places: [
      p("Eravikulam National Park", 10.149, 77.047, "National park", 150, 200, 450, 960),
      p("Tea Museum", 10.0934, 77.0525, "Museum", 60, 150, 540, 960),
      p("Mattupetty Dam", 10.1061, 77.1238, "Lake, boating", 60, 30),
      p("Top Station", 10.1217, 77.2453, "Viewpoint", 60, 40),
    ],
  }),
  d("Goa", "Goa", 15.4909, 73.8278, "coast", "coast river city", "Fish curry rice, Bebinca, Prawn balchao, Poi bread", {
    aliases: ["panaji", "panjim"],
    places: [
      p("Basilica of Bom Jesus", 15.5009, 73.9116, "Heritage church", 60, 0),
      p("Fort Aguada", 15.4926, 73.7737, "Fort", 60, 0, 570, 1080),
      p("Calangute Beach", 15.5439, 73.7553, "Beach", 120, 0, 360, 1140),
      p("Fontainhas", 15.4961, 73.8321, "Heritage walk", 60, 0, 360, 1140),
      p("Dudhsagar Falls", 15.3144, 74.3143, "Waterfall, seasonal jeep access", 180, undefined, 540, 960),
    ],
  }),
  d("Manali", "Himachal Pradesh", 32.2396, 77.1887, "himalaya", "mountain snow river forest", "Siddu, Trout, Dham, Thukpa", {
    nearby: ["Solang Valley", "Naggar", "Atal Tunnel"],
    places: [
      p("Hadimba Temple", 32.2484, 77.1807, "Temple", 45, 0, 480, 1080),
      p("Solang Valley", 32.3166, 77.1576, "Adventure valley", 180, 0),
      p("Vashisht Hot Springs", 32.2659, 77.1889, "Hot spring", 60, 0, 420, 1200),
      p("Naggar Castle", 32.1118, 77.1645, "Heritage", 90, 50, 540, 1080),
    ],
  }),
  d("Jaipur", "Rajasthan", 26.9124, 75.7873, "desert", "city desert", "Dal baati churma, Ghewar, Pyaaz kachori, Laal maas", {
    places: [
      p("Amber Fort", 26.9855, 75.8513, "Fort", 150, 200, 480, 1050),
      p("Hawa Mahal", 26.9239, 75.8267, "Heritage", 45, 50, 540, 1020),
      p("City Palace", 26.9258, 75.8237, "Palace", 90, 300, 570, 1020),
      p("Jantar Mantar", 26.9248, 75.8246, "Observatory", 45, 50, 540, 1020),
    ],
  }),
  d("Coonoor", "Tamil Nadu", 11.353, 76.7959, "hills", "mountain forest", "Nilgiri tea, Bakery snacks, South Indian meals"),
  d("Kodaikanal", "Tamil Nadu", 10.2381, 77.4892, "hills", "mountain forest lake", "Homemade chocolates, Plum cake, South Indian meals"),
  d("Wayanad", "Kerala", 11.605, 76.083, "hills", "mountain forest lake", "Malabar biryani, Bamboo rice payasam, Banana chips", { aliases: ["kalpetta"] }),
  d("Chikkamagaluru", "Karnataka", 13.3161, 75.772, "hills", "mountain forest", "Filter coffee, Malnad thali, Akki roti", { aliases: ["chikmagalur"] }),
  d("Hampi", "Karnataka", 15.335, 76.46, "plains", "river city", "Jolada roti oota, South Indian meals"),
  d("Mysuru", "Karnataka", 12.2958, 76.6394, "plains", "city lake", "Mysore pak, Mysore masala dosa, Filter coffee", { aliases: ["mysore"] }),
  d("Tirupati", "Andhra Pradesh", 13.6288, 79.4192, "plains", "mountain city", "Tirupati laddu, Andhra meals"),
  d("Araku Valley", "Andhra Pradesh", 18.3273, 82.8775, "hills", "mountain forest", "Bamboo chicken, Araku coffee", { aliases: ["araku"] }),
  d("Hyderabad", "Telangana", 17.385, 78.4867, "plains", "city lake", "Hyderabadi biryani, Irani chai, Haleem (seasonal)"),
  d("Puducherry", "Puducherry", 11.9416, 79.8083, "coast", "coast city", "French bakery, Seafood, Creole dishes", { aliases: ["pondicherry"] }),
  d("Mahabaleshwar", "Maharashtra", 17.9237, 73.6586, "hills", "mountain forest lake", "Strawberry and cream, Vada pav, Thalipeeth"),
  d("Udaipur", "Rajasthan", 24.5854, 73.7125, "desert", "city lake", "Dal baati, Gatte ki sabzi, Mawa kachori"),
  d("Jaisalmer", "Rajasthan", 26.9157, 70.9083, "desert", "desert city", "Ker sangri, Ghotua ladoo, Makhania lassi"),
  d("Kutch", "Gujarat", 23.242, 69.6669, "desert", "desert coast", "Dabeli, Kutchi thali", { aliases: ["bhuj"] }),
  d("Daman", "Dadra and Nagar Haveli and Daman and Diu", 20.3974, 72.8328, "coast", "coast", "Seafood, Gujarati thali"),
  d("Shimla", "Himachal Pradesh", 31.1048, 77.1734, "himalaya", "mountain forest snow", "Siddu, Chana madra, Apple products"),
  d("Rishikesh", "Uttarakhand", 30.0869, 78.2676, "himalaya", "mountain river forest", "Aloo puri, Garhwali thali (vegetarian town)"),
  d("Agra", "Uttar Pradesh", 27.1767, 78.0081, "plains", "city river", "Petha, Bedai and jalebi"),
  d("Varanasi", "Uttar Pradesh", 25.3176, 82.9739, "plains", "city river", "Banarasi paan, Kachori sabzi, Malaiyo (winter)"),
  d("Amritsar", "Punjab", 31.634, 74.8723, "plains", "city", "Amritsari kulcha, Lassi, Langar at the Golden Temple"),
  d("Kurukshetra", "Haryana", 29.9695, 76.8783, "plains", "city", "Haryanvi thali, Kadhi"),
  d("Delhi", "Delhi", 28.6139, 77.209, "plains", "city river", "Chole bhature, Parathas, Chaat", { aliases: ["new delhi"] }),
  d("Chandigarh", "Chandigarh", 30.7333, 76.7794, "plains", "city lake", "Chole kulche, Punjabi thali"),
  d("Srinagar", "Jammu and Kashmir", 34.0837, 74.7973, "himalaya", "mountain lake snow", "Wazwan, Kahwa, Rogan josh"),
  d("Leh", "Ladakh", 34.1526, 77.5771, "highdesert", "mountain river desert snow", "Thukpa, Momos, Butter tea"),
  d("Khajuraho", "Madhya Pradesh", 24.8318, 79.9199, "plains", "city", "Bafla, Poha and jalebi"),
  d("Pachmarhi", "Madhya Pradesh", 22.4674, 78.4346, "hills", "mountain forest", "Dal bafla, Local sweets"),
  d("Chitrakote", "Chhattisgarh", 19.2066, 81.7006, "plains", "river forest", "Chila, Fara", { aliases: ["jagdalpur"] }),
  d("Bodh Gaya", "Bihar", 24.6961, 84.9911, "plains", "city", "Litti chokha, Tilkut", { aliases: ["bodhgaya"] }),
  d("Netarhat", "Jharkhand", 23.4833, 84.2667, "hills", "mountain forest", "Dhuska, Thekua"),
  d("Puri", "Odisha", 19.8135, 85.8312, "coast", "coast city", "Mahaprasad, Chhena poda, Dalma"),
  d("Darjeeling", "West Bengal", 27.041, 88.2663, "himalaya", "mountain forest", "Darjeeling tea, Momos, Thukpa"),
  d("Gangtok", "Sikkim", 27.3389, 88.6065, "himalaya", "mountain river snow", "Momos, Phagshapa, Temi tea"),
  d("Shillong", "Meghalaya", 25.5788, 91.8933, "northeast", "mountain forest lake", "Jadoh, Dohneiiong, Pukhlein"),
  d("Kaziranga", "Assam", 26.5775, 93.1711, "northeast", "forest river", "Assamese thali, Khar, Pitha"),
  d("Tawang", "Arunachal Pradesh", 27.586, 91.859, "himalaya", "mountain snow lake", "Thukpa, Zan, Butter tea"),
  d("Kohima", "Nagaland", 25.6751, 94.1086, "northeast", "mountain forest", "Smoked pork, Axone dishes"),
  d("Imphal", "Manipur", 24.817, 93.9368, "northeast", "city lake", "Eromba, Chamthong, Black rice kheer"),
  d("Aizawl", "Mizoram", 23.7271, 92.7176, "northeast", "mountain forest", "Bai, Vawksa rep"),
  d("Agartala", "Tripura", 23.8315, 91.2868, "northeast", "city lake", "Mui borok, Chakhwi"),
  d("Port Blair", "Andaman and Nicobar Islands", 11.6234, 92.7265, "island", "coast forest", "Seafood, South Indian and Bengali meals", { aliases: ["sri vijaya puram", "andaman"] }),
  d("Lakshadweep", "Lakshadweep", 10.5593, 72.6358, "island", "coast", "Tuna dishes, Coconut rice", { aliases: ["kavaratti"] }),
];

export function findDestination(query: string): Destination | undefined {
  const q = query.trim().toLowerCase().split(",")[0];
  return DESTINATIONS.find((x) => x.name.toLowerCase() === q || x.aliases?.includes(q));
}
