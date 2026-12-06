/**
 * Tasmanian animals for the turnaround word cards: Kai asked to learn the English names of the
 * animals he meets in Tasmania (2026-12-06). Each card shows the animal from the front, the side
 * and the back (public/art/animals/<id>-<view>.webp), turning slowly, with the name read aloud.
 *
 * Pronunciations are Australian English. Facts are written for this app from general knowledge of
 * each species; "look for" names the features that tell it apart from its look-alikes.
 */

export interface TasAnimal {
  id: string;
  name: string;
  /** Other names people use in Tasmania. */
  aka?: string;
  zh: string;
  sci: string;
  ipa: string;
  kind: "marsupial" | "monotreme" | "bird" | "mammal";
  /** What to look for to tell it apart. */
  look: string;
  fact: string;
  /** Extinct: shown with a note, never as an animal you can meet. */
  extinct?: boolean;
}

export const TAS_ANIMALS: TasAnimal[] = [
  { id: "devil", name: "Tasmanian devil", zh: "袋獾（塔斯馬尼亞惡魔）", sci: "Sarcophilus harrisii", ipa: "/tæzˈmeɪniən ˈdevəl/", kind: "marsupial", look: "Black fur, a white band across the chest, a big head and strong jaws.", fact: "The world's largest meat-eating marsupial. Its loud screech at night gave it the name \"devil\"." },
  { id: "eastern-quoll", name: "eastern quoll", zh: "東部袋鼬", sci: "Dasyurus viverrinus", ipa: "/ˈiːstən kwɒl/", kind: "marsupial", look: "White spots on the body but none on the tail; fawn or black fur.", fact: "It died out on the mainland, so Tasmania is its last wild home." },
  { id: "spotted-tailed-quoll", name: "spotted-tailed quoll", aka: "tiger quoll", zh: "斑尾袋鼬（虎袋鼬）", sci: "Dasyurus maculatus", ipa: "/ˈspɒtəd teɪld kwɒl/", kind: "marsupial", look: "Bigger than the eastern quoll, with white spots running down the tail too.", fact: "The largest quoll, and a good climber that hunts in trees." },
  { id: "wombat", name: "common wombat", zh: "袋熊", sci: "Vombatus ursinus", ipa: "/ˈwɒmbæt/", kind: "marsupial", look: "Round, solid body, short legs, a broad flat nose and small ears.", fact: "It leaves cube-shaped droppings, and its pouch opens backwards so no dirt gets in while it digs." },
  { id: "echidna", name: "short-beaked echidna", zh: "短吻針鼴", sci: "Tachyglossus aculeatus setosus", ipa: "/əˈkɪdnə/", kind: "monotreme", look: "Spines and fur together, a thin beak-like snout and big digging claws.", fact: "One of only two kinds of mammal that lay eggs. Tasmanian echidnas have thicker fur than mainland ones." },
  { id: "platypus", name: "platypus", zh: "鴨嘴獸", sci: "Ornithorhynchus anatinus", ipa: "/ˈplætəpəs/", kind: "monotreme", look: "A soft, duck-like bill, webbed feet and a flat tail like a beaver's.", fact: "It closes its eyes underwater and finds food by sensing tiny electric signals with its bill." },
  { id: "bennetts-wallaby", name: "Bennett's wallaby", aka: "red-necked wallaby", zh: "紅頸袋鼠（班尼特袋鼠）", sci: "Notamacropus rufogriseus rufogriseus", ipa: "/ˈbenəts ˈwɒləbi/", kind: "marsupial", look: "A reddish neck and shoulders, black paws and a white stripe on the lip.", fact: "The wallaby you'll see most often in Tasmania, grazing at dusk in paddocks and parks." },
  { id: "pademelon", name: "Tasmanian pademelon", zh: "塔斯馬尼亞小袋鼠", sci: "Thylogale billardierii", ipa: "/ˈpædiˌmelən/", kind: "marsupial", look: "Smaller and rounder than a wallaby, with a short thick tail and a reddish belly.", fact: "Common in Tasmania but almost gone from the mainland. It makes tunnels through thick grass." },
  { id: "forester-kangaroo", name: "Forester kangaroo", aka: "eastern grey kangaroo", zh: "森林袋鼠（東部灰袋鼠）", sci: "Macropus giganteus tasmaniensis", ipa: "/ˈfɒrəstə ˌkæŋɡəˈruː/", kind: "marsupial", look: "Tall and grey-brown with a long, thick tail. Much bigger than a wallaby.", fact: "Tasmania's only kangaroo, and its largest native land animal." },
  { id: "bandicoot", name: "eastern barred bandicoot", zh: "東部斑紋袋狸", sci: "Perameles gunnii", ipa: "/ˈiːstən bɑːd ˈbændiˌkuːt/", kind: "marsupial", look: "A long pointed nose and pale stripes across the back and hips.", fact: "It digs small cone-shaped holes in lawns while hunting for grubs at night." },
  { id: "brushtail-possum", name: "common brushtail possum", zh: "帚尾袋貂", sci: "Trichosurus vulpecula", ipa: "/ˈbrʌʃteɪl ˈpɒsəm/", kind: "marsupial", look: "A thick, bushy tail, large pointed ears and silver-grey or dark brown fur.", fact: "Tasmanian brushtails are bigger and often darker than mainland ones. They're happy living in roofs." },
  { id: "ringtail-possum", name: "common ringtail possum", zh: "環尾袋貂", sci: "Pseudocheirus peregrinus", ipa: "/ˈrɪŋteɪl ˈpɒsəm/", kind: "marsupial", look: "A thin tail with a white tip, curled into a ring; small round ears.", fact: "It uses its tail like a fifth hand and builds round nests called dreys." },
  { id: "sugar-glider", name: "sugar glider", zh: "蜜袋鼯", sci: "Petaurus breviceps", ipa: "/ˈʃʊɡə ˈɡlaɪdə/", kind: "marsupial", look: "Small and grey with a dark stripe down the back and a skin flap from wrist to ankle.", fact: "It can glide about 50 metres between trees. It was brought to Tasmania in the 1800s." },
  { id: "little-penguin", name: "little penguin", aka: "fairy penguin", zh: "小藍企鵝（神仙企鵝）", sci: "Eudyptula minor", ipa: "/ˈlɪtl ˈpeŋɡwən/", kind: "bird", look: "The smallest penguin: slate-blue back, white front and no crest.", fact: "They come ashore after dark to their burrows. Watch with a red light only, never a camera flash." },
  { id: "fur-seal", name: "Australian fur seal", zh: "澳洲海狗", sci: "Arctocephalus pusillus doriferus", ipa: "/ɒˈstreɪliən fɜː siːl/", kind: "mammal", look: "Small ear flaps and front flippers it can walk on; thick dark brown fur.", fact: "Big groups rest on rocky islands off Tasmania. Males are several times heavier than females." },
  { id: "wedge-tailed-eagle", name: "wedge-tailed eagle", zh: "楔尾鵰", sci: "Aquila audax fleayi", ipa: "/wedʒ teɪld ˈiːɡəl/", kind: "bird", look: "Very large and dark, with a long tail shaped like a wedge in flight.", fact: "Australia's biggest bird of prey. The Tasmanian form is endangered and nests in tall old trees." },
  { id: "native-hen", name: "Tasmanian native-hen", aka: "turbo chook", zh: "塔斯馬尼亞秧雞", sci: "Tribonyx mortierii", ipa: "/tæzˈmeɪniən ˈneɪtɪv hen/", kind: "bird", look: "A plump, olive-brown, flightless bird with a white patch on each side and red eyes.", fact: "It can't fly but runs very fast, which is why locals call it the \"turbo chook\"." },
  { id: "green-rosella", name: "green rosella", zh: "綠玫瑰鸚鵡", sci: "Platycercus caledonicus", ipa: "/ɡriːn rəʊˈzelə/", kind: "bird", look: "A yellow-green body, a blue cheek patch and a red band above the beak.", fact: "Found only in Tasmania and the Bass Strait islands. It's the largest rosella." },
  { id: "black-currawong", name: "black currawong", zh: "黑噪鵲", sci: "Strepera fuliginosa", ipa: "/blæk ˈkʌrəwɒŋ/", kind: "bird", look: "All black with yellow eyes, a heavy beak and white tips on the wings and tail.", fact: "Found only in Tasmania. Its loud call sounds a bit like its name." },
  { id: "thylacine", name: "thylacine", aka: "Tasmanian tiger", zh: "袋狼（塔斯馬尼亞虎）", sci: "Thylacinus cynocephalus", ipa: "/ˈθaɪləsiːn/", kind: "marsupial", look: "Dog-like shape with dark stripes across the lower back and a stiff tail.", fact: "The last known thylacine died in Hobart Zoo in 1936. Today it lives on in Tasmania's coat of arms.", extinct: true },
];

export const tasAnimalById = (id: string) => TAS_ANIMALS.find((a) => a.id === id);
