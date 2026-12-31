// Things to find along the road. They're there for fun and have nothing to do with the attacks,
// so each says where its facts come from.

export const PLACES = { lahore: "Lahore", islamabad: "Islamabad" } as const;
export type Place = keyof typeof PLACES;

export interface Dish {
  name: string;
  /** In rupees, as listed on the day in `priced`. */
  price: number;
  from?: true;
}

export interface Find {
  id: string;
  place: Place;
  name: string;
  urdu: string;
  /** Shown in the notebook until it's found. */
  hint: string;
  line: string;
  source: { name: string; url: string };
  menu?: { address: string; priced: string; dishes: Dish[] };
}

const wiki = (page: string, name: string) => ({ name: `Wikipedia: ${name}`, url: `https://en.wikipedia.org/wiki/${page}` });

export const FINDS = [
  {
    id: "kite", place: "lahore", name: "Black kite", urdu: "چیل",
    hint: "It circles over the mosque",
    line: "It rides warm air over crowded cities, and lives in Lahore all year.",
    source: wiki("Black_kite", "Black kite"),
  },
  {
    id: "owlet", place: "lahore", name: "Spotted owlet", urdu: "اُلّو",
    hint: "Two big eyes on an old wall",
    line: "A small owl that has got used to city life. It hunts at night, but you can often see it by day too.",
    source: wiki("Spotted_owlet", "Spotted owlet"),
  },
  {
    id: "hornbill", place: "lahore", name: "Indian grey hornbill", urdu: "دھنیش",
    hint: "A very long beak near Minar-e-Pakistan",
    line: "The mother seals herself inside a hollow tree to nest. The father feeds her through a small slit.",
    source: wiki("Indian_grey_hornbill", "Indian grey hornbill"),
  },
  {
    id: "bats", place: "lahore", name: "Indian flying fox", urdu: "بڑی چمگادڑ",
    hint: "Hanging upside down by the river",
    line: "One of the biggest bats in the world. In Lahore they sleep in the trees of Jinnah Garden and like to be near water.",
    source: { name: "Turkish Journal of Zoology, 2015", url: "https://journals.tubitak.gov.tr/zoology/vol39/iss3/3/" },
  },
  {
    id: "tiger", place: "lahore", name: "Plain tiger butterfly", urdu: "تتلی",
    hint: "Orange wings in the flowers",
    line: "Its caterpillars eat milkweed, which makes it taste so bad that most predators leave it alone. Recorded at Lahore’s botanical garden.",
    source: { name: "Checklist of butterflies, Lahore, 2025", url: "https://v2.pjsir.org/index.php/biological-sciences/article/view/3150" },
  },
  {
    id: "devil", place: "lahore", name: "Devil’s tree", urdu: "الستونیا",
    hint: "A tree you’d smell before you see it",
    line: "It flowers in Lahore in October, just in time for Halloween. One Lahori plant blogger says it smells of cardamom in milk.",
    source: { name: "Plants of Lahore, October 2013", url: "https://plantsoflahore.blogspot.com/2013/10/fragrance-of-alstonia-ul-ston-e-uh.html" },
  },
  {
    id: "haveli", place: "lahore", name: "Haveli Restaurant", urdu: "حویلی",
    hint: "Dinner with a view of the mosque",
    line: "On Food Street, right across from the Badshahi Masjid.",
    source: { name: "Menupak", url: "https://www.menupak.com/lahore/desi-food/haveli-restaurant-lahore" },
    menu: {
      address: "Food Street, Fort Road", priced: "29 May 2026",
      dishes: [
        { name: "Lahori mutton karahi, half", price: 2595 },
        { name: "Beef nihari", price: 1695 },
        { name: "Lahori chicken karahi, half", price: 1145 },
      ],
    },
  },
  {
    id: "waris", place: "lahore", name: "Waris Nihari", urdu: "وارث نہاری",
    hint: "A big pot of nihari",
    line: "One dish, many ways: nihari, with bone marrow if you ask for nalli.",
    source: { name: "Menupak", url: "https://www.menupak.com/lahore/desi-food/waris-nihari-lahore" },
    menu: {
      address: "Abkari Road, Anarkali", priced: "4 June 2026",
      dishes: [
        { name: "Special nihari", price: 2250 },
        { name: "Fried nalli nihari", price: 1700 },
        { name: "Plain nihari", price: 750 },
      ],
    },
  },
  {
    id: "leopard", place: "islamabad", name: "Leopard", urdu: "تیندوا",
    hint: "Up in the hills, watching",
    line: "Leopards really do live in the Margalla Hills, right behind the capital.",
    source: wiki("Margalla_Hills_National_Park", "Margalla Hills National Park"),
  },
  {
    id: "monkey", place: "islamabad", name: "Rhesus monkey", urdu: "بندر",
    hint: "It wants your snacks",
    line: "A good swimmer, and happy to eat people’s food and rubbish. Please don’t feed it.",
    source: wiki("Rhesus_macaque", "Rhesus macaque"),
  },
  {
    id: "porcupine", place: "islamabad", name: "Indian crested porcupine", urdu: "سیہہ",
    hint: "Don’t hug this one",
    line: "It stays in its den all day and spends about seven hours a night looking for food.",
    source: wiki("Indian_crested_porcupine", "Indian crested porcupine"),
  },
  {
    id: "kalij", place: "islamabad", name: "Kalij pheasant", urdu: "کلیج",
    hint: "A red face at the edge of the pines",
    line: "A forest bird of the Himalayan foothills. People took it to Hawaii in 1962 as a game bird.",
    source: wiki("Kalij_pheasant", "Kalij pheasant"),
  },
  {
    id: "deer", place: "islamabad", name: "Barking deer", urdu: "کاکڑ",
    hint: "Small antlers, past the mosque",
    line: "One of the animals the Margalla Hills are known for, along with the leopard and the grey goral.",
    source: wiki("Margalla_Hills_National_Park", "Margalla Hills National Park"),
  },
  {
    id: "pansy", place: "islamabad", name: "Blue pansy butterfly", urdu: "نیلی تتلی",
    hint: "Blue wings near the road",
    line: "One of 17 butterflies that a two-year survey found to be common around Islamabad and the Potohar.",
    source: { name: "Punjab University Journal of Zoology, 2024", url: "https://dx.doi.org/10.17582/journal.pujz/2024/39.2.151.162" },
  },
  {
    id: "daudi", place: "islamabad", name: "Chrysanthemum", urdu: "گلِ داؤدی",
    hint: "Pots in every colour",
    line: "The autumn flower. Islamabad holds a whole show for it at the Rose and Jasmine Garden.",
    source: { name: "The Express Tribune, December 2024", url: "https://tribune.com.pk/story/2514297/entertainment" },
  },
  {
    id: "savour", place: "islamabad", name: "Savour Foods", urdu: "سیور فوڈز",
    hint: "Follow the smell of pulao",
    line: "Pulao kabab is why people keep going back.",
    source: { name: "South Islamabad Eats", url: "https://southislamabadeats.com/savour-foods-menu-dha-phase-2/" },
    menu: {
      address: "DHA Phase 2 branch", priced: "December 2026",
      dishes: [
        { name: "Pulao kabab", price: 490, from: true },
        { name: "Chicken pulao, single", price: 707, from: true },
        { name: "Kheer", price: 228 },
      ],
    },
  },
] as const satisfies readonly Find[];

export type FindId = (typeof FINDS)[number]["id"];

const KEY = "haveli-found";
type Shelf = Pick<Storage, "getItem" | "setItem">;

/** What this visitor has found. Kept in their browser if it allows that, and nowhere else. */
export class Notebook {
  private readonly ids = new Set<string>();
  private readonly shelf: Shelf | null;

  constructor(shelf: Shelf | null) {
    this.shelf = shelf;
    try {
      const saved: unknown = JSON.parse(shelf?.getItem(KEY) ?? "[]");
      if (Array.isArray(saved)) for (const { id } of FINDS) if (saved.includes(id)) this.ids.add(id);
    } catch {
      // damaged or blocked: start an empty notebook
    }
  }

  get size(): number {
    return this.ids.size;
  }

  has(id: FindId): boolean {
    return this.ids.has(id);
  }

  add(id: FindId): void {
    this.ids.add(id);
    try {
      this.shelf?.setItem(KEY, JSON.stringify([...this.ids]));
    } catch {
      // full or blocked: it still lasts until the page is closed
    }
  }
}

/** Reading `localStorage` throws in some private windows. */
export function shelf(): Shelf | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
