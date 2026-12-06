/**
 * The restaurant challenge's tables: guests, what they say, and how a professional waiter answers.
 * Original dialogue written for Polyglot Lab, in Australian English, built on the Kwan Ho menu
 * (src/data/restaurant/menu.ts). Service practice follows Australian guidance: check allergies
 * with the kitchen and mark them on the order (FSANZ, Tasmanian Department of Health), and serve
 * alcohol responsibly (Tasmanian RSA). See docs/RESTAURANT.md.
 */
import { dishById, type Dish } from "./menu";

export type Stage = "greet" | "drinks" | "menu" | "order" | "kitchen" | "serve" | "problem" | "bill";
export type Grade = "best" | "casual" | "wrong";

export interface Choice {
  text: string;
  grade: Grade;
  /** Why this answer is right, too casual, or wrong. */
  why: string;
}

interface StepBase {
  stage: Stage;
  /** What the guest says. */
  guest: string;
  /** A wrong answer here is a safety mistake (allergy, coeliac, alcohol): a red card. */
  safety?: boolean;
  /** Answered well, this step earns the recommendation star. */
  upsell?: boolean;
}

export interface ChooseStep extends StepBase {
  kind: "choose";
  options: Choice[];
}

/** Pick every dish on the list that fits the guest's request. */
export interface MenuStep extends StepBase {
  kind: "menu";
  task: string;
  candidates: string[];
  fits: (d: Dish) => boolean;
  why: string;
}

/** Type the key sentence. */
export interface TypeStep extends StepBase {
  kind: "type";
  task: string;
  answer: string;
  accept: RegExp[];
  why: string;
}

export type Step = ChooseStep | MenuStep | TypeStep;

export interface Table {
  id: string;
  title: string;
  /** Who's sitting there, in a line. */
  guests: string;
  /** The rank that unlocks this table: 0 trainee, 1 waiter, 2 senior, 3 head waiter. */
  rank: 0 | 1 | 2 | 3;
  steps: Step[];
}

const c = (text: string, grade: Grade, why: string): Choice => ({ text, grade, why });
const noPeanutsOrNuts = (d: Dish) => !d.contains.includes("peanut") && !d.contains.includes("treenut");

export const TABLES: Table[] = [
  {
    id: "date-night",
    title: "Table 4: a couple on a date",
    guests: "Two guests with a booking at 7, celebrating an anniversary.",
    rank: 0,
    steps: [
      {
        kind: "choose",
        stage: "greet",
        guest: "Hi there, we've got a booking for two at seven, under Mitchell.",
        options: [
          c("Good evening, welcome to Kwan Ho. Yes, Mitchell for two, lovely. Your table's by the window. Please follow me.", "best", "Greets them, confirms the booking and leads them to the table."),
          c("Yep, no worries, sit wherever.", "casual", "Too casual for a booked table, and it doesn't confirm the booking."),
          c("Sorry, we're full tonight.", "wrong", "They have a booking: check the booking list before you answer."),
        ],
      },
      {
        kind: "choose",
        stage: "drinks",
        guest: "It's our anniversary, actually. Could we get something a bit special to drink?",
        upsell: true,
        options: [
          c("Happy anniversary! For something special, the A by Arras sparkling is a beautiful Tasmanian bubbly, $14 a glass. Shall I bring two?", "best", "Congratulates them and recommends one specific drink, with the price."),
          c("We've got heaps of drinks. Have a look at the list.", "casual", "Leaves them alone with the list. A short recommendation is better service."),
          c("Champagne's free for anniversaries.", "wrong", "Never promise anything free unless the manager says so."),
        ],
      },
      {
        kind: "choose",
        stage: "menu",
        guest: "We've never been here before. How does the menu work?",
        options: [
          c("Our dishes are made for sharing. For two people, I'd suggest two or three mains with rice, or a starter each and two mains.", "best", "Explains sharing and gives a clear number of dishes for two."),
          c("Just order whatever, mate.", "casual", "Not helpful: first-time guests need a short guide."),
          c("Each person has to order one main only.", "wrong", "Not true here: the dishes are for sharing."),
        ],
      },
      {
        kind: "type",
        stage: "serve",
        guest: "(The mains have just arrived. Check back with the table a few minutes later.)",
        task: "Type a short check-back question.",
        answer: "How is everything?",
        accept: [/how('s| is) everything/i, /how (are you finding|is) the (food|meal|dishes)/i, /everything (ok|okay|alright|good)/i, /are you enjoying/i],
        why: "Check back two or three minutes after the food arrives: \"How is everything?\" or \"How are you finding the dishes?\"",
      },
      {
        kind: "choose",
        stage: "bill",
        guest: "That was beautiful. Could we grab the bill, please?",
        options: [
          c("Of course. I'll bring it right over. Will you be paying by card?", "best", "Polite, quick, and asks how they'll pay."),
          c("Pay at the front.", "casual", "Too short. If guests pay at the counter, say it politely: \"You can pay at the counter when you're ready.\""),
          c("Are you sure you don't want to order more?", "wrong", "They asked for the bill. Don't push."),
        ],
      },
    ],
  },
  {
    id: "coeliac",
    title: "Table 7: a coeliac guest",
    guests: "Three friends. One of them has coeliac disease.",
    rank: 0,
    steps: [
      {
        kind: "choose",
        stage: "order",
        guest: "Just so you know, I'm coeliac. Is the fried rice OK for me?",
        safety: true,
        options: [
          c("Thanks for letting me know. The Kwan Ho Fried Rice can be made gluten free. I'll tell the kitchen you're coeliac so they avoid cross-contact.", "best", "Says it can be made gluten free (it isn't as it comes) and tells the kitchen about cross-contact."),
          c("Yeah nah, should be fine.", "casual", "Never guess for a coeliac guest. Check, then answer."),
          c("Yes, everything with rice is gluten free.", "wrong", "Not true: soy sauce usually has wheat, and fried food can share oil. The (g) dishes need to be made gluten free on purpose."),
        ],
      },
      {
        kind: "menu",
        stage: "order",
        guest: "What else can I have? Nothing spicy, please.",
        safety: true,
        task: "Pick every dish that can be made gluten free AND has no chilli.",
        candidates: ["ling-jade", "kung-pao-chicken", "scallop-steamed", "sweet-sour-chicken", "seasonal-veg", "prawn-garlic", "mapo-tofu", "xlb"],
        fits: (d) => !!d.gf && d.spice === 0,
        why: "Look for the (g) mark and no chilli. Sweet Sour Chicken and Xiao Long Bao have no (g); Kung Pao and Ma Po Tofu are spicy.",
      },
      {
        kind: "type",
        stage: "kitchen",
        guest: "(You're putting the order through. What do you write on the ticket for the coeliac guest's dishes?)",
        task: "Type the note for the kitchen (two words is enough).",
        answer: "Coeliac, gluten free",
        accept: [/coeliac|celiac/i, /gluten[- ]?free|\bgf\b/i],
        safety: true,
        why: "Write \"COELIAC – GF\" on the ticket and tell the chef as well, so the kitchen uses clean pans and gluten-free sauces.",
      },
      {
        kind: "choose",
        stage: "serve",
        guest: "Is this one mine? The gluten free one?",
        safety: true,
        options: [
          c("Yes, this is your gluten free Jade Pink Ling. The kitchen made it separately for you.", "best", "Names the dish and confirms it's the gluten free one."),
          c("I think so, yeah.", "casual", "Not sure is not good enough for a coeliac guest: check the ticket first."),
          c("They're all the same, just share them.", "wrong", "The gluten free dish must go to the coeliac guest, clearly marked."),
        ],
      },
    ],
  },
  {
    id: "crayfish",
    title: "Table 2: live crayfish",
    guests: "A family of four visiting from Melbourne.",
    rank: 0,
    steps: [
      {
        kind: "choose",
        stage: "menu",
        guest: "We'd love to try the Tassie crayfish. How much is it?",
        options: [
          c("It's $32 per 100 grams. Our crayfish are usually one kilo or more, so about $320 and up. I can check today's sizes for you.", "best", "Explains the price per weight and gives a rough total before they order."),
          c("It's market price.", "casual", "Say the real price: guests should know the cost before they order."),
          c("It's $32.", "wrong", "$32 is per 100 grams, not for the whole crayfish. This mistake makes a very angry guest at the end."),
        ],
      },
      {
        kind: "choose",
        stage: "menu",
        guest: "How do you cook it?",
        upsell: true,
        options: [
          c("You can have it as sashimi with a second course for $25 extra, with ginger and shallot, or with spicy salt. With ginger and shallot, handmade noodles are $3 extra per person.", "best", "Lists the ways and the extra costs."),
          c("However you like.", "casual", "Tell them the options on the menu."),
          c("Only boiled.", "wrong", "Wrong: the menu has sashimi, ginger and shallot, and spicy salt."),
        ],
      },
      {
        kind: "choose",
        stage: "order",
        guest: "Can the kids have some plain rice with that?",
        options: [
          c("Of course. Steamed jasmine rice is $5 per person. Would you like it for all four?", "best", "Gives the price and checks how many."),
          c("Sure.", "casual", "OK, but check how many and mention it's charged per person."),
          c("Rice is free.", "wrong", "Jasmine rice is $5 per person."),
        ],
      },
    ],
  },
  {
    id: "sunday-group",
    title: "Table 10: a Sunday group",
    guests: "Eight workmates on a Sunday, splitting the bill.",
    rank: 0,
    steps: [
      {
        kind: "choose",
        stage: "bill",
        guest: "What's this 15% on the bill?",
        options: [
          c("That's our Sunday and public holiday surcharge, 15%. It's on the menu as well.", "best", "Explains it simply and shows it's written on the menu."),
          c("Dunno, it's just there.", "casual", "You must know the surcharge. Explain it."),
          c("It's a tip.", "wrong", "It's a surcharge, not a tip. Tipping is optional in Australia."),
        ],
      },
      {
        kind: "choose",
        stage: "bill",
        guest: "Can we split it eight ways?",
        options: [
          c("No problem. I'll split it evenly into eight. Just tap your cards one by one when you're ready.", "best", "Agrees, explains how, and keeps it simple."),
          c("Ugh, that's a lot.", "casual", "Never complain in front of guests."),
          c("We only take one card per table.", "wrong", "Not the house rule here. Splitting the bill is normal."),
        ],
      },
      {
        kind: "choose",
        stage: "bill",
        guest: "Can I use my Federal Group gift card?",
        options: [
          c("I'm sorry, Federal Group gift cards can't be used at Kwan Ho. You can pay by card or cash.", "best", "Says no politely and gives other ways to pay."),
          c("Nah.", "casual", "Too short. Explain and offer another way."),
          c("Sure, any gift card works.", "wrong", "The menu says Federal Group gift cards can't be redeemed here."),
        ],
      },
    ],
  },
  {
    id: "eight-treasures",
    title: "Table 5: the special duck",
    guests: "An older couple who walked in without a booking.",
    rank: 0,
    steps: [
      {
        kind: "choose",
        stage: "order",
        guest: "We'll have the Eight Treasures Duck, please.",
        options: [
          c("I'm sorry, the Eight Treasures Duck needs a day's notice. I could book it for you for another night, or tonight I'd suggest the Shanghai Style Duck.", "best", "Explains why, offers to pre-order, and suggests a dish they can have tonight."),
          c("Can't do that one.", "casual", "Say why, and offer something else."),
          c("No worries, it'll be 20 minutes.", "wrong", "It needs one day's notice: don't promise what the kitchen can't do."),
        ],
      },
      {
        kind: "choose",
        stage: "order",
        guest: "Is the minimum spend per table?",
        options: [
          c("It's $35 per person for dining in, so $70 for the two of you.", "best", "Exact rule and the total for their table."),
          c("It's not much, don't worry.", "casual", "Give the number."),
          c("There's no minimum.", "wrong", "There is: $35 per person for dining in."),
        ],
      },
    ],
  },
  {
    id: "spice",
    title: "Table 3: how hot is it?",
    guests: "Two backpackers who love chilli, and one who doesn't.",
    rank: 0,
    steps: [
      {
        kind: "choose",
        stage: "menu",
        guest: "What do the little chillies mean?",
        options: [
          c("They show how spicy a dish is, from one chilli for mild up to four for very hot. The Chilli Herb Chicken has four, so it's really hot.", "best", "Explains the marks with a real example."),
          c("Spicy stuff.", "casual", "Explain the scale: one is mild, four is very hot."),
          c("They mean it's vegetarian.", "wrong", "The chilli marks are about heat, not vegetarian food."),
        ],
      },
      {
        kind: "menu",
        stage: "order",
        guest: "Our mate can't do any chilli at all. What's safe for him?",
        task: "Pick every dish with no chilli marks.",
        candidates: ["chilli-herb-chicken", "cashew-chicken", "beef-black-pepper", "mapo-tofu", "short-rib", "xiangxi-pork", "kou-yuk", "garlic-ribs"],
        fits: (d) => d.spice === 0,
        why: "No chilli marks: Chicken Cashew Nut, Eye Fillet Black Pepper, Cape Grim Short Rib and Kou Yuk. Garlic Pork Ribs have fresh chilli.",
      },
    ],
  },
  {
    id: "peanut-allergy",
    title: "Table 8: a peanut allergy",
    guests: "Parents with a seven-year-old who has a peanut allergy.",
    rank: 1,
    steps: [
      {
        kind: "choose",
        stage: "order",
        guest: "Our son has a peanut allergy. Which dishes are safe for him?",
        safety: true,
        options: [
          c("Thank you for telling me. How serious is the allergy? I'll check every dish with the chef and mark the allergy on your order.", "best", "Asks how serious it is, checks with the chef, and marks the order. Never answer from memory."),
          c("Most of our food doesn't have peanuts.", "casual", "\"Most\" isn't safe. Check with the chef."),
          c("The Kung Pao Chicken is great for kids.", "wrong", "Kung Pao Chicken has peanuts. This could be dangerous."),
        ],
      },
      {
        kind: "menu",
        stage: "order",
        guest: "What could he have from these?",
        safety: true,
        task: "Pick every dish with NO peanuts and NO other nuts listed. (You'll still check with the chef.)",
        candidates: ["kung-pao-chicken", "sweet-sour-chicken", "kou-shui-chicken", "cashew-chicken", "veg-fried-rice", "kungpo-mushroom", "chilli-herb-chicken", "gai-larn"],
        fits: noPeanutsOrNuts,
        why: "Kung Pao Chicken, Kou Shui Chicken, Kung Po Mushroom and Chilli Herb Chicken have peanuts; Chicken Cashew Nut has cashews.",
      },
      {
        kind: "type",
        stage: "kitchen",
        guest: "(You're telling the chef about the order.)",
        task: "Type what you say to the chef (one short sentence).",
        answer: "Peanut allergy on table eight.",
        accept: [/peanut/i],
        safety: true,
        why: "Say it out loud and write it: \"Peanut allergy, table 8\". The chef checks the sauces and uses clean woks.",
      },
      {
        kind: "choose",
        stage: "problem",
        guest: "Hang on, is that a peanut on his rice?",
        safety: true,
        options: [
          c("I'm so sorry. Please don't let him eat any more. I'll take it away and get the manager and the chef right now.", "best", "Stops him eating, takes it away and gets the manager at once."),
          c("Just pick it off, it's only one.", "casual", "Never: the whole dish may be contaminated."),
          c("No, that's a cashew.", "wrong", "Never argue. Take the dish away and get the manager."),
        ],
      },
    ],
  },
  {
    id: "vegetarian",
    title: "Table 6: vegetarian and vegan",
    guests: "A vegetarian and her vegan partner.",
    rank: 1,
    steps: [
      {
        kind: "choose",
        stage: "order",
        guest: "Is the Braised Tomago Tofu vegetarian? It's in the vegetarian section.",
        safety: true,
        options: [
          c("Good question. It's in that section, but it has sun-dried scallop, so it isn't vegetarian. The Trio of Mushrooms is a lovely vegetarian choice.", "best", "Reads the ingredients, not just the section, and suggests another dish."),
          c("Yeah, everything in that section is.", "casual", "Check the ingredients: this one has scallop."),
          c("Yes, tofu is vegetarian.", "wrong", "The dish has sun-dried scallop."),
        ],
      },
      {
        kind: "choose",
        stage: "order",
        guest: "And for my partner, is the Vegetarian Singapore Noodle vegan?",
        options: [
          c("It's vegetarian but not vegan, as it has egg. I can ask the kitchen if they can make it without egg.", "best", "Knows the difference and offers to ask the kitchen."),
          c("Pretty much.", "casual", "Vegans need a clear answer: it has egg."),
          c("Yes, vegetarian and vegan mean the same.", "wrong", "Vegan means no animal products at all, including egg, dairy and honey."),
        ],
      },
      {
        kind: "menu",
        stage: "order",
        guest: "What else is vegetarian?",
        task: "Pick every dish with no meat or seafood in it.",
        candidates: ["trio-mushrooms", "tomago-tofu", "three-delicacies", "pa-duck", "seasonal-veg", "eggplant-claypot", "crispy-eggplant", "mapo-tofu"],
        fits: (d) => !!d.vegetarian,
        why: "Yu Xiang Eggplant and Ma Po Tofu both have pork mince; Pa Duck is duck; Tomago Tofu has scallop.",
      },
    ],
  },
  {
    id: "complaint",
    title: "Table 9: a long wait",
    guests: "A businessman in a hurry.",
    rank: 1,
    steps: [
      {
        kind: "choose",
        stage: "problem",
        guest: "We've been waiting ages for our mains. What's going on?",
        options: [
          c("I'm really sorry about the wait. Let me check with the kitchen right now and come straight back with a time.", "best", "Apologises, acts, and promises an update."),
          c("The kitchen's busy, mate.", "casual", "An excuse isn't help. Apologise and find out."),
          c("It's not my fault.", "wrong", "Never blame anyone in front of the guest."),
        ],
      },
      {
        kind: "choose",
        stage: "problem",
        guest: "This isn't what I ordered. I asked for the beef, not the lamb.",
        options: [
          c("I'm so sorry about that. I'll take this back and get your Eye Fillet out as quickly as possible.", "best", "Apologises, fixes it, no arguing."),
          c("Are you sure? I wrote lamb.", "casual", "Don't argue with the guest about the order."),
          c("The lamb's nice too, just try it.", "wrong", "Bring what the guest ordered."),
        ],
      },
    ],
  },
  {
    id: "seafood-allergy",
    title: "Table 1: a shellfish allergy",
    guests: "A woman with a shellfish allergy, dining with her mother.",
    rank: 1,
    steps: [
      {
        kind: "choose",
        stage: "order",
        guest: "I'm allergic to shellfish. Is the X.O Style Squid OK?",
        safety: true,
        options: [
          c("Squid is a mollusc, and X.O sauce usually has dried seafood too, so I wouldn't recommend it. Let me check with the chef which dishes are safe for you.", "best", "Explains why it's risky and checks with the chef."),
          c("Squid isn't really shellfish, so it's fine.", "wrong", "Many shellfish allergies include molluscs like squid, scallops and oysters. Check what the guest reacts to."),
          c("Maybe just try a little bit.", "casual", "Never suggest a guest test an allergy."),
        ],
      },
      {
        kind: "menu",
        stage: "order",
        guest: "What about these?",
        safety: true,
        task: "Pick every dish with no shellfish (no crustaceans and no molluscs) listed.",
        candidates: ["pa-duck", "cumin-lamb", "beef-black-pepper", "crab-tofu", "singapore-noodle", "chicken-soup", "jellyfish", "seasonal-veg"],
        fits: (d) => !d.contains.includes("crustacean") && !d.contains.includes("mollusc"),
        why: "Mushroom Pa Duck has oyster sauce (from oysters); Singapore Noodle has prawn; Crab Tofu and Jellyfish Platter are seafood.",
      },
    ],
  },
  {
    id: "rsa",
    title: "Table 12: drinks at the bar",
    guests: "Two young guests, and later a loud table that has had a lot to drink.",
    rank: 2,
    steps: [
      {
        kind: "choose",
        stage: "drinks",
        guest: "Two Margaritas, thanks!",
        safety: true,
        options: [
          c("Sure. Could I please see some ID for both of you first?", "best", "If a guest looks under 25, ask for ID politely before serving alcohol."),
          c("You look old enough, I'll trust you.", "casual", "Guessing an age is not responsible service. Check ID."),
          c("Here you go!", "wrong", "Serving a minor is against the law. Check ID when guests look young."),
        ],
      },
      {
        kind: "choose",
        stage: "drinks",
        guest: "(Slurring) Another round of shots for the table, mate!",
        safety: true,
        options: [
          c("I'm sorry, I can't serve you any more alcohol tonight. Can I get you some water, or something to eat?", "best", "Refuses politely and firmly, and offers water or food. Refusing an intoxicated guest is the law."),
          c("Last one, OK?", "wrong", "You must not serve a guest who is intoxicated."),
          c("Ask someone else.", "casual", "Don't pass it on. Refuse politely yourself and tell the manager."),
        ],
      },
      {
        kind: "choose",
        stage: "drinks",
        guest: "What wine goes with the Shanghai duck?",
        upsell: true,
        options: [
          c("I'd suggest the Dalrymple Pinot Noir from Pipers River. It's a light Tasmanian red that works really well with duck. $15 a glass.", "best", "One clear suggestion, why it works, and the price."),
          c("Red, I guess.", "casual", "Name a wine and say why."),
          c("We don't have wine.", "wrong", "We have a full wine list."),
        ],
      },
    ],
  },
  {
    id: "banquet",
    title: "Table 11: can't decide",
    guests: "Four colleagues who can't decide what to order.",
    rank: 2,
    steps: [
      {
        kind: "choose",
        stage: "menu",
        guest: "There's so much choice. What would you recommend?",
        upsell: true,
        options: [
          c("If you'd like to try a bit of everything, our Classic banquet is $85 per person, or the Premium is $125 with scallops, king prawns and wagyu.", "best", "Offers the banquets with prices and what makes the Premium special."),
          c("Everything's good.", "casual", "Give a real recommendation."),
          c("The most expensive dish.", "wrong", "Recommend what suits them, not just the price."),
        ],
      },
      {
        kind: "type",
        stage: "menu",
        guest: "Is the banquet for the whole table?",
        task: "Type the answer: the banquet is ordered for everyone at the table.",
        answer: "Yes, the banquet is for the whole table.",
        accept: [/whole table|everyone|all of you|the table/i],
        why: "Banquets are usually ordered for the whole table: \"Yes, it's for the whole table.\"",
      },
    ],
  },
];

/** Steps that ask about a dish name the guest can see on the menu. */
export const dishName = (id: string) => dishById(id)?.name ?? id;

export const RANKS = ["Trainee", "Waiter", "Senior Waiter", "Head Waiter"] as const;
/** Clean shifts (no red card) needed at each rank to move up. */
export const SHIFTS_TO_RANK_UP = 3;
export const TABLES_PER_SHIFT = 4;
