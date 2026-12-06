/**
 * The restaurant challenge's menu and drinks list: Kwan Ho, a Chinese restaurant on the River
 * Derwent in Hobart. Kai works with this menu and asked for it to be used as it is (2026-12-06).
 *
 * Tags come from the printed menu: (g) "available in gluten free option" and the chilli marks.
 * Allergen notes come only from the ingredients the menu lists; the game always teaches checking
 * with the kitchen, because a printed list is never the whole recipe.
 */

export type Allergen = "peanut" | "treenut" | "crustacean" | "mollusc" | "fish" | "egg" | "wheat" | "sesame" | "soy";

export interface Dish {
  id: string;
  name: string;
  zh: string;
  section: string;
  /** Price in AUD; a string when it isn't a single number ("32 / 100 g", "16 / 22"). */
  price: number | string;
  desc: string;
  /** (g): can be made gluten free on request. It is not gluten free as it comes. */
  gf?: boolean;
  /** Chilli marks on the menu, 0–4. */
  spice: number;
  /** Ingredients from the description that matter for allergies and diets. */
  contains: Allergen[];
  meat?: "pork" | "chicken" | "duck" | "beef" | "lamb" | "seafood";
  /** No meat or seafood in the listed ingredients. */
  vegetarian?: boolean;
  note?: string;
}

const d = (id: string, section: string, name: string, zh: string, price: Dish["price"], desc: string, o: Partial<Dish> = {}): Dish => ({ id, section, name, zh, price, desc, spice: 0, contains: [], ...o });

export const MENU: Dish[] = [
  // Warm appetizers
  d("scallop-steamed", "Warm Appetizer", "Sea Scallop (6pcs)", "姜葱蒸鲜带子", 36, "Nova Scotia scallops steamed with ginger and shallot, seasoned soya", { gf: true, contains: ["mollusc", "soy", "wheat"], meat: "seafood" }),
  d("xlb", "Warm Appetizer", "WuXi 'Xiao Long Bao' (4pcs)", "无锡小笼包", 18, "steamed dumplings filled with pork meat and pork broth, black vinegar dipping", { contains: ["wheat"], meat: "pork" }),
  d("shao-mai", "Warm Appetizer", "Shao Mai (4pcs)", "鲜虾烧卖", 24, "steamed dumplings filled with prawn, bamboo, sun dried prawn roe, seasoned soya dipping", { contains: ["crustacean", "wheat", "soy"], meat: "seafood" }),
  d("truffle-dumplings", "Warm Appetizer", "Truffle Mushroom Dumplings (4pcs)", "黑松露鲜菇饺", 20, "steamed dumplings filled with fresh assorted mushrooms, truffle pâté, seasoned soya dipping", { contains: ["wheat", "soy"], vegetarian: true, note: "Check the truffle pâté with the kitchen for a strict vegetarian or vegan." }),
  d("chao-shou", "Warm Appetizer", "Sichuan 'Chao Shou' (6pcs)", "红油抄手", 18, "pork wontons in aged vinegar broth, shiitake, black fungus, bok choy, sesame oil, Sichuan chilli oil", { spice: 2, contains: ["wheat", "sesame"], meat: "pork" }),
  d("pork-bun", "Warm Appetizer", "Pork Belly Bun (2pcs)", "荷叶夾猪腩肉", 20, "slow braised pork belly, cucumber, hoi sin sauce in a steamed white flour bun", { contains: ["wheat"], meat: "pork" }),
  d("spring-roll", "Warm Appetizer", "Vegetarian Spring Roll (4pcs)", "素三丝春卷", 16, "wombok, shiitake, black fungus, carrots, sweet and sour sauce", { contains: ["wheat"], vegetarian: true }),
  d("oysters", "Warm Appetizer", "Tasmanian Pacific Oysters, Bruny Island (12pcs)", "刺身生蚝 / 泰酱炸生蚝", 48, "natural, or crispy fried with Thai sweet chilli", { contains: ["mollusc"], meat: "seafood" }),
  // Cold appetizers
  d("jellyfish", "Cold Appetizer", "Jellyfish Seafood Platter", "海蜇拌三丝", 24, "marinated jellyfish, scallops, prawns, squid, carrot, shallot, chilli", { gf: true, contains: ["crustacean", "mollusc"], meat: "seafood" }),
  d("kou-shui-chicken", "Cold Appetizer", "Sichuan 'Kou Shui' Chicken", "川味口水鸡", 20, "cold steamed white cut chicken, peanuts, pickled cabbage, shallot, Sichuan chilli oil", { spice: 2, contains: ["peanut"], meat: "chicken" }),
  d("duck-quarter", "Cold Appetizer", "Shanghai Style Duck (quarter bird)", "上海酱鸭", 26, "braised duck, aged soy, Asian spices, served warm", { contains: ["soy", "wheat"], meat: "duck" }),
  d("cucumber", "Cold Appetizer", "Garlic Smashed Cucumber", "蒜蓉拍黄瓜", 16, "smashed cucumber dressed in garlic, sesame oil, seasoned soy", { contains: ["sesame", "soy", "wheat"], vegetarian: true }),
  // Soup
  d("crab-soup", "Soup", "Crab Spinach Soup", "蟹肉菠菜羹", 15, "blue swimmer crab meat, spinach puree, potatoes, onion, crispy Chinese donut, rich broth", { gf: true, contains: ["crustacean", "wheat"], meat: "seafood" }),
  d("hot-sour", "Soup", "Sichuan Hot & Sour Soup", "酸辣汤", 12, "bamboo shoots, tofu, black fungus, carrots, egg yolk, chilli oil, aged vinegar, rich broth", { gf: true, spice: 2, contains: ["egg", "soy"] }),
  d("chicken-soup", "Soup", "Chicken Mushroom Soup", "冬菇鸡丝羹", 12, "shredded chicken, shiitake, rich broth", { gf: true, meat: "chicken" }),
  d("soup-day", "Soup", "Soup of the Day (serves 4)", "老火汤（四位）", 38, "daily double stewed soup", { note: "Ask the kitchen what today's soup is made with." }),
  // Live Tasmanian seafood
  d("crayfish", "Live Tasmanian Seafood", "Crayfish, South Cape (per 100 g)", "龙虾", "32 / 100 g", "cooked as sashimi (2 courses +$25), ginger and shallot (handmade noodles +$3 per person) or spicy salt", { contains: ["crustacean"], meat: "seafood", note: "Live seafood is usually 1 kg or more. Tell the guest the weight and the price before ordering." }),
  d("abalone", "Live Tasmanian Seafood", "Black Lip Abalone, West Coast (per 100 g)", "野生黑边鲍", "26 / 100 g", "sautéed with ginger, shallots and seasonal vegetables, or steamboat (+$25)", { contains: ["mollusc"], meat: "seafood", note: "Priced by weight: check today's weight with the kitchen." }),
  d("morwong", "Live Tasmanian Seafood", "Banded Morwong, East Coast (per 100 g)", "三刀鱼", "24 / 100 g", "steamed with ginger, spring onions, seasoned soy", { contains: ["fish", "soy", "wheat"], meat: "seafood", note: "Priced by weight." }),
  // Fish
  d("ling-dry-braised", "Fish", "Dry Braised Pink Ling", "干烧鲮鱼伊面底", 42, "pan fried then braised with ginger, tomato, chilli, fermented rice wine, on E-fu noodles", { spice: 1, contains: ["fish", "wheat"], meat: "seafood" }),
  d("ling-jade", "Fish", "Jade Pink Ling", "翡翠炒鲮鱼片", 40, "sautéed fillets, snow peas, garlic, ginger, carrots, Shao Xing rice wine", { gf: true, contains: ["fish"], meat: "seafood" }),
  d("ling-hunan", "Fish", "Pink Ling Hunan Style (4pcs)", "剁椒蒸鲮鱼", 40, "steamed fillets, capsicum, salted chilli, garlic, seasoned soy", { gf: true, spice: 2, contains: ["fish", "soy", "wheat"], meat: "seafood" }),
  d("ling-chilli-broth", "Fish", "Chilli Broth Ling", "水煮鲮鱼片", 38, "fillets, enoki, bean sprouts, lettuce poached in Sichuan chilli broth", { spice: 3, contains: ["fish"], meat: "seafood" }),
  d("squirrel-snapper", "Fish", "Squirrel Mandarin Snapper", "松鼠红鲷", 70, "deep fried whole de-boned snapper, diced prawn, corn, peas, carrot, sweet and sour sauce", { contains: ["fish", "crustacean", "wheat"], meat: "seafood" }),
  // Squid
  d("squid-salt", "Squid", "Spicy Salt Squid", "椒盐鲜鱿鱼条", 36, "deep fried then tossed with spicy salt, five spices, fresh chilli, spring onions", { gf: true, spice: 1, contains: ["mollusc", "wheat"], meat: "seafood" }),
  d("squid-xo", "Squid", "X.O Style Squid", "XO 酱四季豆炒鲜鱿鱼", 36, "sautéed with snake beans and house-made X.O chilli sauce (contains cured ham)", { spice: 1, contains: ["mollusc"], meat: "seafood", note: "X.O sauce has cured ham and usually dried seafood: check with the kitchen for allergies." }),
  // King prawns
  d("prawn-claypot", "King Prawns", "Shacha King Prawns Claypot (8pcs)", "姜葱沙茶粉丝虾煲", 45, "ginger, shallot, glass noodles, Shacha sauce", { gf: true, contains: ["crustacean"], meat: "seafood" }),
  d("prawn-dry-braised", "King Prawns", "Dry-Braised King Prawns (8pcs)", "干烧凤尾虾", 45, "pan fried then braised with ginger, tomato, chilli, fermented rice wine", { spice: 1, contains: ["crustacean"], meat: "seafood" }),
  d("prawn-salt-pepper", "King Prawns", "Salt & Pepper King Prawns (8pcs)", "椒盐凤尾虾", 45, "deep fried then tossed with spicy salt, five spices, fresh chilli, spring onions", { spice: 1, contains: ["crustacean", "wheat"], meat: "seafood" }),
  d("prawn-garlic", "King Prawns", "Garlic King Prawns, shells on or off (8pcs)", "蒜蓉蒸开边虾碌", 48, "whole prawns steamed with fresh and roasted garlic", { gf: true, contains: ["crustacean"], meat: "seafood" }),
  d("prawn-soya", "King Prawns", "Soya King Prawns, shells on (8pcs)", "豉油皇虾碌", 48, "wok fried whole prawns sautéed with supreme soy", { contains: ["crustacean", "soy", "wheat"], meat: "seafood" }),
  // Scallops
  d("scallop-ginger", "Scallop", "Scallops, Ginger & Shallot (Tasmanian 42 / Canadian 55)", "姜葱炒帶子", "42 / 55", "sautéed with ginger, spring onion, asparagus", { gf: true, contains: ["mollusc"], meat: "seafood" }),
  d("scallop-xo", "Scallop", "Scallops, XO Sauce with Honey Bean (Tasmanian 42 / Canadian 55)", "XO 酱蜜豆炒帶子", "42 / 55", "sautéed with honey beans and house-made X.O. chilli sauce (contains cured ham)", { spice: 1, contains: ["mollusc"], meat: "seafood", note: "X.O sauce has cured ham and usually dried seafood: check with the kitchen for allergies." }),
  d("scallop-kungpo", "Scallop", "Scallops, Kung Po with Cashew Nut (Tasmanian 42 / Canadian 55)", "宮保腰果带子", "42 / 55", "stir fried with capsicum, peanut, cashew, Sichuan peppercorns, mild chilli", { gf: true, spice: 1, contains: ["mollusc", "peanut", "treenut"], meat: "seafood" }),
  // Crab
  d("crab-omelette", "Blue Swimmer Crab", "Crab Omelette", "蟹肉欧姆蛋", 42, "pan fried egg with crab meat, mushroom, snake bean, onion, oyster sauce", { contains: ["crustacean", "egg", "mollusc"], meat: "seafood" }),
  d("crab-tofu", "Blue Swimmer Crab", "Crab Tofu Claypot", "蟹肉豆腐煲", 42, "crab meat, silky tofu, ginger, spring onion, in a claypot", { gf: true, contains: ["crustacean", "soy"], meat: "seafood" }),
  d("crab-salt", "Blue Swimmer Crab", "Spicy Salt Whole Crab (2pcs)", "椒盐花蟹", 48, "deep fried whole crab tossed with spicy salt, five spices, fresh chilli", { gf: true, spice: 1, contains: ["crustacean", "wheat"], meat: "seafood" }),
  d("crab-ginger", "Blue Swimmer Crab", "Ginger & Shallot Whole Crab (2pcs)", "姜葱炒花蟹", 48, "whole crab sautéed with ginger and shallot, Shao Xing rice wine", { gf: true, contains: ["crustacean"], meat: "seafood" }),
  // Chicken
  d("kung-pao-chicken", "Chicken", "Kung Pao Chicken", "宮保鸡丁", 34, "diced chicken, capsicum, Sichuan peppercorns, peanuts, mild chilli", { gf: true, spice: 1, contains: ["peanut"], meat: "chicken" }),
  d("black-bean-chicken", "Chicken", "Chicken Black Bean Claypot", "干葱豆豉鸡煲", 34, "diced chicken, capsicum, onion, ginger, black beans, in a claypot", { contains: ["soy"], meat: "chicken" }),
  d("sweet-sour-chicken", "Chicken", "Sweet Sour Chicken", "生炒甜酸鸡", 34, "deep fried chicken with capsicum, onion, sweet and sour sauce", { contains: ["wheat"], meat: "chicken" }),
  d("chilli-herb-chicken", "Chicken", "Chilli Herb Chicken", "歌乐山辣子鸡", 34, "deep fried chicken tossed with dried chillies, peanuts, ginger, sesame oil, garlic", { spice: 4, contains: ["peanut", "sesame"], meat: "chicken" }),
  d("cashew-chicken", "Chicken", "Chicken Cashew Nut", "西芹腰果鸡丁", 34, "diced chicken, cashew nuts, celery, garlic", { contains: ["treenut"], meat: "chicken" }),
  // Duck
  d("duck-half", "Duck", "Shanghai Style Duck (half bird)", "上海酱鸭", 48, "braised duck, aged soy, Asian spices, served warm", { contains: ["soy", "wheat"], meat: "duck" }),
  d("pa-duck", "Duck", "Mushroom 'Pa' Duck", "三色菇扒鸭", 48, "braised duck, assorted mushrooms, seasonal vegetables, oyster sauce", { contains: ["mollusc"], meat: "duck" }),
  d("eight-treasures", "Duck", "Eight Treasures Duck", "八宝鸭", 138, "whole de-boned duck stuffed with glutinous rice, chicken, prawns, dried scallops, prosciutto, mushrooms, lotus seed", { contains: ["crustacean", "mollusc"], meat: "duck", note: "Needs 1 day's notice." }),
  // Pork
  d("xiangxi-pork", "Pork", "Xiangxi Stir-fry Pork", "湘西农家小炒肉", 32, "thin sliced pork belly, red and green chilli, ginger, garlic, black beans", { spice: 4, contains: ["soy"], meat: "pork" }),
  d("vinegar-pork-chop", "Pork", "Aged Vinegar Pork Chop", "镇江唐排骨", 32, "deep fried pork chop tossed in aged vinegar sauce", { contains: ["wheat"], meat: "pork" }),
  d("mapo-tofu", "Pork", "Ma Po Tofu", "麻婆豆腐", 26, "tofu, pork mince, Sichuan peppercorn oil, broad bean chilli sauce, garlic", { gf: true, spice: 3, contains: ["soy"], meat: "pork" }),
  d("eggplant-claypot", "Pork", "'Yu Xiang' Eggplant Claypot", "鱼香茄子煲", 30, "braised eggplant, pork mince, spring onion, Yu Xiang sauce", { spice: 1, contains: ["soy"], meat: "pork" }),
  d("garlic-ribs", "Pork", "Garlic Pork Ribs", "秘制蒜香骨", 30, "crunchy pork ribs with fresh garlic, spring onion, fresh chilli", { spice: 1, meat: "pork" }),
  d("kou-yuk", "Pork", "Kou Yuk", "梅菜扣肉", 38, "slow braised pork belly steamed with preserved mustard greens", { meat: "pork" }),
  // Lamb
  d("cumin-lamb", "Lamb", "Spicy Cumin Lamb Cutlets (4pcs)", "孜然羊架", 38, "marinated lamb cutlets, deep fried then tossed with cumin, capsicum, onion", { gf: true, meat: "lamb" }),
  d("lamb-garlic-scapes", "Lamb", "Lamb with Garlic Scapes", "蒜苔炒羊肩肉", 34, "lamb shoulder, garlic scapes, green and red chillies, garlic", { gf: true, spice: 1, meat: "lamb" }),
  // Beef
  d("beef-black-pepper", "Beef", "Eye Fillet Black Pepper (300 g)", "黑椒小牛扒", 45, "black angus beef with mushrooms, tomato, black pepper", { gf: true, meat: "beef" }),
  d("beef-chilli-broth", "Beef", "Chilli Broth Eye Fillet (300 g)", "水煮牛柳", 42, "eye fillet, enoki, bean sprouts, lettuce in Sichuan chilli broth", { spice: 3, meat: "beef" }),
  d("short-rib", "Beef", "Cape Grim Short Rib", "秘制牛仔骨", 42, "slow braised, finished with the chef's barbecue 'Wei Lin' sauce", { meat: "beef" }),
  d("brisket", "Beef", "Beef Brisket", "萝卜焖牛腩", 38, "double braised with white radish and fermented bean curd", { contains: ["soy"], meat: "beef" }),
  d("beef-donut", "Beef", "Eye Fillet Cubes with Savoury Donut", "老油条牛肉粒", 45, "eye fillet with capsicum, crispy fried dough and 'Wei Lin' sauce", { contains: ["wheat"], meat: "beef" }),
  d("wagyu", "Beef", "Wagyu Beef, marbling 5+ (250 g)", "葱爆和牛", 85, "seared sirloin cubes with spring onion, seasoned soy, Shao Xing rice wine", { gf: true, contains: ["soy", "wheat"], meat: "beef" }),
  // Vegetarian
  d("kungpo-mushroom", "Vegetarian", "Kung Po Mushroom", "宮保鮮菇", 28, "king oyster mushroom, capsicum, peanut, Sichuan peppercorns, mild chilli", { gf: true, spice: 1, contains: ["peanut"], vegetarian: true }),
  d("snake-bean", "Vegetarian", "Snake Bean", "蒜蓉四季豆", 24, "sautéed with garlic", { gf: true, spice: 1, vegetarian: true }),
  d("gai-larn", "Vegetarian", "Gai Larn", "姜汁或蚝油芥兰", 24, "Chinese broccoli stir fried with ginger, or steamed with vegetarian oyster sauce", { gf: true, vegetarian: true }),
  d("crispy-eggplant", "Vegetarian", "Crispy Vinaigrette Eggplant", "陈醋脆皮茄子", 24, "dark soy marinated eggplant, deep fried, with aged vinegar", { contains: ["soy", "wheat"], vegetarian: true }),
  d("trio-mushrooms", "Vegetarian", "Trio of Mushrooms", "三色菇扒小棠菜", 28, "shiitake, oyster and button mushrooms with vegetarian oyster sauce, on baby bok choy", { gf: true, vegetarian: true }),
  d("tomago-tofu", "Vegetarian", "Braised Tomago Tofu", "瑶柱菇丝扒豆腐", 28, "braised tofu and wombok, shredded shiitake, sun-dried scallop", { gf: true, contains: ["mollusc", "soy", "egg"], meat: "seafood", note: "In the vegetarian section, but it has sun-dried scallop: not vegetarian." }),
  d("three-delicacies", "Vegetarian", "Three Delicacies", "地三鲜", 24, "braised potato, capsicum and eggplant, dark soy sauce", { contains: ["soy", "wheat"], vegetarian: true }),
  d("seasonal-veg", "Vegetarian", "Assorted Seasonal Vegetables", "蒜蓉炒時蔬", 24, "broccoli, asparagus, bok choy, snow peas, shiitake, garlic", { gf: true, vegetarian: true }),
  d("veg-singapore", "Vegetarian", "Vegetarian Singapore Noodle", "素星洲炒米粉", 26, "rice vermicelli, egg, capsicum, carrot, bean curd, bean sprouts, curry spice", { gf: true, contains: ["egg", "soy"], vegetarian: true, note: "Vegetarian, not vegan: it has egg." }),
  // Rice and porridge
  d("crab-truffle-rice", "Rice & Porridge", "Crab & Truffle Fried Rice", "黑松露蟹肉黄金炒饭", 38, "crab meat, egg yolk, snow peas, truffle pâté", { contains: ["crustacean", "egg"], meat: "seafood" }),
  d("shanghai-rice", "Rice & Porridge", "Shanghai Rice Claypot", "上海菜饭", 20, "diced aged ham and bok choy, in a claypot", { gf: true, meat: "pork" }),
  d("house-fried-rice", "Rice & Porridge", "Kwan Ho Fried Rice (small 16 / large 22)", "叉烧腊肠炒饭", "16 / 22", "barbecued pork, Chinese sausage, seasonal vegetables, eggs", { gf: true, contains: ["egg"], meat: "pork" }),
  d("veg-fried-rice", "Rice & Porridge", "Vegetarian Fried Rice (small 14 / large 18)", "素炒饭", "14 / 18", "mushroom, corn, peas, carrot, vegetables, eggs", { gf: true, contains: ["egg"], vegetarian: true }),
  d("nian-gao", "Rice & Porridge", "Shanghai Nian Gao (sticky rice cake)", "上海年糕", 24, "rice cake, diced pork, mushroom, bok choy", { gf: true, meat: "pork" }),
  d("century-egg-congee", "Rice & Porridge", "Thousand Year Old Egg & Pork Porridge", "皮蛋瘦肉粥", 18, "porridge with century egg, diced pork, spring onion, pickles, wonton pastry", { contains: ["egg", "wheat"], meat: "pork" }),
  d("crab-congee", "Rice & Porridge", "Crab Rice Porridge", "蟹肉粥", 28, "crab meat, ginger, spring onion, pickles, wonton pastry", { gf: true, contains: ["crustacean", "wheat"], meat: "seafood" }),
  d("jasmine-rice", "Rice & Porridge", "Steamed Jasmine Rice (per person)", "丝苗米饭", 5, "jasmine rice", { vegetarian: true }),
  d("you-tiao", "Rice & Porridge", "Savoury Chinese Dough", "油条", 5, "deep fried Chinese donut, seasoned soy dipping", { contains: ["wheat", "soy"], vegetarian: true }),
  d("rice-dumpling", "Rice & Porridge", "Glutinous Rice Dumplings (sweet)", "酒酿小丸子", 5, "sweet rice dumplings in fermented rice wine with egg", { contains: ["egg"], vegetarian: true }),
  // Noodles
  d("crab-efu", "Noodles", "Crab E-Fu Noodle", "蟹肉干烧伊面", 38, "braised handmade e-fu noodles, crab meat, chives, shiitake", { contains: ["crustacean", "wheat", "egg"], meat: "seafood" }),
  d("singapore-noodle", "Noodles", "Singapore Noodle", "星洲炒米粉", 28, "rice vermicelli, prawn, barbecued pork, bean sprouts, curry spice, sesame", { gf: true, contains: ["crustacean", "sesame"], meat: "pork" }),
  d("beef-ho-fun", "Noodles", "Black Angus Beef Ho Fun", "干炒牛河", 28, "flat rice noodles, beef strips, garlic chives, bean sprouts, seasoned soya, sesame", { contains: ["soy", "wheat", "sesame"], meat: "beef" }),
  d("shanghai-noodle", "Noodles", "Shanghai Noodle", "上海粗炒面", 24, "stir fried hokkien noodles, sliced pork, seasonal vegetables", { contains: ["wheat"], meat: "pork" }),
];

export const BANQUETS = [
  { id: "classic", name: "Kwan Ho 'Classic'", price: "85 per person", courses: "spring roll, pork belly bun, cumin lamb cutlet, sweet sour chicken, Shanghai noodle, short rib, seasonal vegetables, fried rice, katsu fried ice cream" },
  { id: "premium", name: "Kwan Ho 'Premium'", price: "125 per person", courses: "shao mai, truffle mushroom dumplings, Canadian scallops, salt & pepper king prawns, dry braised pink ling, wagyu beef, snake bean, prawn fried rice, warm chocolate fondant" },
  { id: "vegetarian", name: "Vegetarian banquet", price: "from 75 per person (min. 2 people, 8 dishes)", courses: "ask the staff" },
] as const;

export const HOUSE_RULES = [
  "15% surcharge on Sundays and public holidays.",
  "Minimum spend for dining in: $35 per person.",
  "(g) = available in a gluten free option. Tell the kitchen.",
  "Live seafood is usually 1 kg or more; it is priced by weight.",
  "Eight Treasures Duck needs 1 day's notice.",
  "Federal Group gift cards can't be used at Kwan Ho.",
] as const;

export interface Drink {
  name: string;
  group: string;
  price: number;
  note?: string;
}

export const DRINKS: Drink[] = [
  { group: "Soft drinks", name: "Coke, Coke Zero, Sprite, Fanta, Lift", price: 5 },
  { group: "Soft drinks", name: "Strange Love Ginger Beer (mildly spiced)", price: 6 },
  { group: "Soft drinks", name: "House-made lemon, lime & bitters", price: 5 },
  { group: "Soft drinks", name: "Juice: apple, orange, tomato, pineapple, cranberry", price: 5 },
  { group: "Beer & cider", name: "Moo Brew Pilsner / Pale Ale / Dark Ale (Berriedale, Tas)", price: 14 },
  { group: "Beer & cider", name: "Boag's Premium Lager (Launceston, Tas)", price: 10 },
  { group: "Beer & cider", name: "Boag's Premium Light (Launceston, Tas)", price: 8, note: "light (low alcohol) beer" },
  { group: "Beer & cider", name: "Cascade Draught (Hobart, Tas)", price: 9 },
  { group: "Beer & cider", name: "Tsingtao (China) · Asahi (Japan) · Corona (Mexico)", price: 10 },
  { group: "Beer & cider", name: "Pagan Apple Cider · Frank's Summer Pear Cider (Huon Valley, Tas)", price: 13 },
  { group: "Cocktails", name: "Old Fashioned, Negroni, Mojito, Margarita, Aperol Spritz, Drunken Chinese Boxing", price: 21 },
  { group: "Mocktails", name: "Peach Perfect · Summer Sunset", price: 14, note: "no alcohol" },
  { group: "Wine by the glass", name: "A by Arras Premium Cuvée, sparkling (Pipers River, Tas) 125 ml", price: 14 },
  { group: "Wine by the glass", name: "2022 Pooley Pinot Grigio (Coal River Valley, Tas)", price: 14 },
  { group: "Wine by the glass", name: "2022 Gala Estate Sauvignon Blanc (East Coast, Tas)", price: 13 },
  { group: "Wine by the glass", name: "2021 Rockford Riesling", price: 13 },
  { group: "Wine by the glass", name: "2022 Fraser Gallop Chardonnay (Margaret River, WA)", price: 13 },
  { group: "Wine by the glass", name: "2021 Holm Oak Pig & d'Pooch Moscato (Tamar Valley, Tas)", price: 11, note: "light, sweet" },
  { group: "Wine by the glass", name: "2021 Chartley Estate Rosé (Tamar Valley, Tas)", price: 13 },
  { group: "Wine by the glass", name: "2021 Dalrymple Pinot Noir (Pipers River, Tas)", price: 15 },
  { group: "Wine by the glass", name: "2018 Domaine Clarendon Syrah (McLaren Vale, SA)", price: 15 },
  { group: "Wine by the glass", name: "2022 Frogmore Creek Iced Riesling, dessert wine 90 ml", price: 15 },
];

export const dishById = (id: string) => MENU.find((x) => x.id === id);
