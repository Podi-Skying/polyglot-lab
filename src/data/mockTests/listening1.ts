import type { ListeningTest } from "./types";

/**
 * Mock listening test 1: four parts, forty questions, in the IELTS format. Written for Polyglot Lab;
 * the people, places and businesses are made up (Part 4's history is general knowledge).
 * Recorded with Kokoro-82M by scripts/mock_audio.py into public/audio/mock/<test>-<part>.mp3.
 */

/** Reads each part's intro (scripts/mock-audio-list.ts). */
export const NARRATOR = "bf_alice";

export const LISTENING_1: ListeningTest = {
  id: "l1",
  title: "Listening mock test 1",
  parts: [
    /* ------------------------------------------------------------------ Part 1 */
    {
      id: "p1",
      title: "Part 1",
      intro: "Part 1. You will hear a woman phoning a bike hire company to make a booking.",
      script: [
        { voice: "bm_lewis", text: "Good morning, Harbourside Bike Hire, Dan speaking. How can I help?" },
        { voice: "af_heart", text: "Oh, hi. I'd like to book some bikes for next weekend, please." },
        { voice: "bm_lewis", text: "Of course. Let me just open a booking form. Can I take your name first?" },
        { voice: "af_heart", text: "Yes, it's Rachel Fenwick." },
        { voice: "bm_lewis", text: "Could you spell your surname for me?" },
        { voice: "af_heart", text: "Sure. F. E. N. W. I. C. K." },
        { voice: "bm_lewis", text: "Thanks. And a contact number? Ideally a mobile." },
        { voice: "af_heart", text: "It's oh four one two, five five eight, three oh nine." },
        { voice: "bm_lewis", text: "Let me read that back. Oh four one two, five five eight, three oh nine." },
        { voice: "af_heart", text: "That's right." },
        { voice: "bm_lewis", text: "And how many bikes will you need?" },
        { voice: "af_heart", text: "Well, there are three of us. Me, my husband, and our daughter. But she's only four, so she can't ride on her own yet." },
        { voice: "bm_lewis", text: "No problem. So that's two adult bikes. For a child that age, we can fit a seat on the back of one of the bikes, or you can tow a trailer." },
        { voice: "af_heart", text: "I think she'd feel safer in a trailer. And it has a cover if it rains, doesn't it?" },
        { voice: "bm_lewis", text: "It does, yes. So, two adult bikes and one trailer. What day were you thinking of?" },
        { voice: "af_heart", text: "We were hoping for Sunday, the fifteenth of July." },
        { voice: "bm_lewis", text: "Ah, I'm afraid all our trailers are out that day. There's a family cycling event in town. Could you do the Saturday instead?" },
        { voice: "af_heart", text: "The fourteenth? Yes, that should be fine." },
        { voice: "bm_lewis", text: "Great. And what time would you like to pick the bikes up? We open at half past eight." },
        { voice: "af_heart", text: "Hmm, we have to drive in, so not too early. Shall we say nine o'clock?" },
        { voice: "bm_lewis", text: "Actually, nine is our busiest time, when the tour groups set off. If you come a quarter of an hour later, you won't have to queue." },
        { voice: "af_heart", text: "OK. A quarter past nine, then." },
        { voice: "bm_lewis", text: "Perfect. Now, we're not in the shop on the high street any more. We've moved to the station car park." },
        { voice: "af_heart", text: "Oh. Which side? By the main entrance?" },
        { voice: "bm_lewis", text: "No. The main entrance is on the west side, and it's always full. Come in through the east entrance, and you'll see our green cabin straight away." },
        { voice: "af_heart", text: "The east entrance. Got it. What about helmets? Do we need to bring our own?" },
        { voice: "bm_lewis", text: "No, helmets are included in the price, and so is a lock for each bike. You can hire a basket as well, but that's extra." },
        { voice: "af_heart", text: "I think we'll manage without a basket. Is there anything we need to bring?" },
        { voice: "bm_lewis", text: "Just some identification for each adult. A passport is fine, but most people bring their driving licence." },
        { voice: "af_heart", text: "We'll bring our licences, then. And how much will all that come to?" },
        { voice: "bm_lewis", text: "Adult bikes are twenty-four pounds each for the day, and the trailer is twelve. So that's sixty pounds." },
        { voice: "af_heart", text: "Is there any kind of discount?" },
        { voice: "bm_lewis", text: "Are either of you students, or members of the cycling club?" },
        { voice: "af_heart", text: "No. But we hired bikes from you last year." },
        { voice: "bm_lewis", text: "Then you're a returning customer, so that's eight pounds off. Fifty-two pounds in total, paid on the day." },
        { voice: "af_heart", text: "Lovely. Oh, and could you suggest a nice ride? Nothing too hilly, with the trailer." },
        { voice: "bm_lewis", text: "The coast path is completely flat. Most families ride out to the lighthouse, have lunch at the café there, and come back. It's about twelve kilometres altogether." },
        { voice: "af_heart", text: "The lighthouse. That sounds perfect. Thanks very much for your help." },
        { voice: "bm_lewis", text: "You're welcome. See you on the fourteenth." },
      ],
      groups: [
        {
          kind: "gap",
          instructions: "Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.",
          title: "Harbourside Bike Hire: booking form",
          lines: [
            "Name: Rachel {1}",
            "Mobile number: {2}",
            "Bikes: 2 adult bikes and one {3} for a child",
            "Date: Saturday {4} July",
            "Pick-up time: {5} a.m.",
            "Pick-up place: the {6} entrance of the station car park",
            "The price includes helmets and a {7} for each bike",
            "Each adult must bring a passport or a driving {8}",
            "Total to pay on the day: £{9}",
            "Suggested ride: along the coast path to the {10}",
          ],
        },
      ],
      answers: [
        { n: 1, accept: ["fenwick"] },
        { n: 2, accept: ["0412558309"] },
        { n: 3, accept: ["trailer"] },
        { n: 4, accept: ["14", "14th", "fourteenth"] },
        { n: 5, accept: ["9.15", "quarter past nine"] },
        { n: 6, accept: ["east"] },
        { n: 7, accept: ["lock"] },
        { n: 8, accept: ["licence", "license"] },
        { n: 9, accept: ["52"] },
        { n: 10, accept: ["lighthouse"] },
      ],
    },

    /* ------------------------------------------------------------------ Part 2 */
    {
      id: "p2",
      title: "Part 2",
      intro: "Part 2. You will hear a volunteer coordinator welcoming new volunteers to a wetland nature reserve.",
      script: [
        {
          voice: "bf_emma",
          text: "Good morning, everyone, and welcome to Millbrook Wetland Centre. My name's Helen, and I look after our volunteers, so you'll be seeing quite a lot of me. Before we go outside, I'd like to tell you a little about the centre, and then explain the different jobs you might be doing.",
        },
        {
          voice: "bf_emma",
          text: "Some of you may think this has always been wild land, but in fact, until about thirty years ago, it was a gravel quarry. When the digging stopped, the pits slowly filled with water from the river, and the lakes you see today are those old pits. People often assume it was farmland, and there were certainly farms all around it. You'll also notice some large pipes near the car park. They belong to the water company next door, but their site has never been part of the reserve.",
        },
        {
          voice: "bf_emma",
          text: "We now get around sixty thousand visitors a year. You might expect summer to be our busiest season, but it's actually the winter, when thousands of ducks and geese arrive from the north, and birdwatchers come from all over the country to see them. We do welcome a lot of school groups, but they're still only a small part of the total.",
        },
        {
          voice: "bf_emma",
          text: "Now, before you start any work here, there's one thing you must do. For your first two sessions, you'll work alongside one of our experienced volunteers, so you can see how things are done. You'll also need to complete our safety training, but you can do that at any time in your first month. And we run a bird identification course, which is very popular, but that's entirely optional.",
        },
        {
          voice: "bf_emma",
          text: "As for clothing, the paths can get very muddy, so please wear sensible footwear. We don't supply boots, I'm afraid. But you'll each be given a green jacket with the centre's logo on it, and we ask you to wear it whenever you're on duty, so that visitors can find you. You'll get a name badge too, but you only need that inside the visitor centre.",
        },
        {
          voice: "bf_emma",
          text: "One more important thing. Now and then, you may come across a bird that's been hurt. Please don't try to pick it up or carry it anywhere, however much you want to help. Wild birds get very stressed when they're handled. Some people throw a towel or a coat over the bird to calm it, but please don't do that either. Instead, phone the warden straight away. The number is on the back of your badge.",
        },
        {
          voice: "bf_emma",
          text: "Right. Let me tell you where the different jobs take place. Every Monday morning, we count the birds on the main lake. You might think the best place to do that is from the edge of the reed beds, but the birds fly off as soon as they see people. So the counting is always done from the bird hide, where they can't see you.",
        },
        {
          voice: "bf_emma",
          text: "Many of you said you'd like to help with school groups. The children spend most of their visit at the pond-dipping platform, catching tiny creatures in nets and looking at them under a magnifying glass, so that's where you'll be. We used to run these sessions in the visitor centre, but the children much prefer being outside.",
        },
        {
          voice: "bf_emma",
          text: "After a storm, there's always work to do clearing fallen branches and keeping the paths open. That's mostly on the woodland trail, as you'd expect. It's hard work, but very satisfying.",
        },
        {
          voice: "bf_emma",
          text: "Then there's welcoming visitors and handing out maps. You'd think that would happen in the visitor centre, but a lot of people walk straight onto the trails without going inside. So we have a small kiosk in the car park, and that's where our welcome team stands.",
        },
        {
          voice: "bf_emma",
          text: "And finally, we keep a record of what visitors have seen during the day. There's a big sightings board in the visitor centre, next to the café, and one of you will keep it up to date and help people add their sightings. Right, let's go and get your jackets.",
        },
      ],
      groups: [
        {
          kind: "choice",
          instructions: "Choose the correct letter, A, B or C.",
          items: [
            { n: 11, stem: "What was the site of the wetland centre originally?", options: [["A", "a farm"], ["B", "a gravel quarry"], ["C", "a water company site"]] },
            { n: 12, stem: "What does Helen say about visitors to the centre?", options: [["A", "Most of them come in school groups."], ["B", "Summer is the busiest season."], ["C", "The most visitors come in winter."]] },
            { n: 13, stem: "What must new volunteers do first?", options: [["A", "work with an experienced volunteer"], ["B", "complete the safety training"], ["C", "take a bird identification course"]] },
            { n: 14, stem: "Volunteers on duty must always wear", options: [["A", "their own boots."], ["B", "a name badge."], ["C", "a green jacket."]] },
            { n: 15, stem: "If volunteers find an injured bird, they should", options: [["A", "phone the warden."], ["B", "take it to the visitor centre."], ["C", "cover it with a towel."]] },
          ],
        },
        {
          kind: "match",
          instructions: "Where does each volunteer job take place? Choose FIVE answers from the list and write the correct letter, A–G.",
          options: [
            ["A", "reed beds"],
            ["B", "bird hide"],
            ["C", "visitor centre"],
            ["D", "pond-dipping platform"],
            ["E", "woodland trail"],
            ["F", "car park"],
            ["G", "shop"],
          ],
          items: [
            { n: 16, stem: "counting birds" },
            { n: 17, stem: "helping school groups" },
            { n: 18, stem: "clearing fallen branches" },
            { n: 19, stem: "giving out maps" },
            { n: 20, stem: "recording visitors' sightings" },
          ],
        },
      ],
      answers: [
        { n: 11, accept: ["b"] },
        { n: 12, accept: ["c"] },
        { n: 13, accept: ["a"] },
        { n: 14, accept: ["c"] },
        { n: 15, accept: ["a"] },
        { n: 16, accept: ["b"] },
        { n: 17, accept: ["d"] },
        { n: 18, accept: ["e"] },
        { n: 19, accept: ["f"] },
        { n: 20, accept: ["c"] },
      ],
    },

    /* ------------------------------------------------------------------ Part 3 */
    {
      id: "p3",
      title: "Part 3",
      intro: "Part 3. You will hear two university students, Leo and Amira, discussing a project on food waste in their university canteen.",
      script: [
        { voice: "bf_isabella", text: "So, Leo, we need to finish planning the presentation today. Shall we start with why we chose the canteen?" },
        { voice: "bm_george", text: "Sure. Our tutor did mention a few topics, but the canteen wasn't one of them. And it's not as if getting the data was easy. It took us weeks to get permission." },
        { voice: "bf_isabella", text: "True. I think the real reason was that we both eat there every day, and we kept noticing how much food went into the bins." },
        { voice: "bm_george", text: "Exactly. We'd seen it ourselves. So let's say that." },
        { voice: "bf_isabella", text: "OK. Then the first week's results. What surprised me was that it wasn't bread. I really expected bread to be the biggest problem." },
        { voice: "bm_george", text: "Me too. And the salads hardly showed up at all. It was the vegetables. The cooked vegetables served with the main meals. People just left them on their plates." },
        { voice: "bf_isabella", text: "Right. Now, methods. We used three: the interviews, the questionnaire, and weighing the bins. Which one should we say was the most useful?" },
        { voice: "bm_george", text: "The interviews with the kitchen staff were interesting, but they mostly told us what we already knew. For me, it has to be the weighing. That gave us real numbers, day by day." },
        { voice: "bf_isabella", text: "I agree. Without the weights, we'd just have opinions." },
        { voice: "bm_george", text: "And the questionnaire. We had over three hundred replies, so the number wasn't a problem." },
        { voice: "bf_isabella", text: "No, and it was short enough, too. But that question about portion size, I don't think people understood it. Some thought it meant the size of the plate." },
        { voice: "bm_george", text: "Yes, the answers to that one were all over the place. We should admit that." },
        { voice: "bf_isabella", text: "Then our recommendation. I know some people suggested charging students for the food they waste." },
        { voice: "bm_george", text: "That would be really unpopular. And smaller plates have been tried in other places, with mixed results." },
        { voice: "bf_isabella", text: "So we go with letting students choose a small or a regular portion. It's simple, and it's what most people asked for in the questionnaire." },
        { voice: "bm_george", text: "Agreed. Right, now, who's doing what? I can write the introduction, since I wrote the proposal." },
        { voice: "bf_isabella", text: "Great. And I'll make the charts. I've already put the bin weights into a spreadsheet." },
        { voice: "bm_george", text: "What about contacting the catering manager to show her our results? I'm happy to do it." },
        { voice: "bf_isabella", text: "Actually, she knows me from the interviews. It might be better if I write to her." },
        { voice: "bm_george", text: "Fair enough. Then the references. That's a lot of checking." },
        { voice: "bf_isabella", text: "Let's split it. You take the books, and I'll do the articles. Then it's done in half the time." },
        { voice: "bm_george", text: "OK, we'll both do it. And the slides?" },
        { voice: "bf_isabella", text: "You're much better at design than I am." },
        { voice: "bm_george", text: "Fine, I'll do the slides. But I'll need your charts by Friday." },
      ],
      groups: [
        {
          kind: "choice",
          instructions: "Choose the correct letter, A, B or C.",
          items: [
            { n: 21, stem: "Why did the students choose the canteen for their project?", options: [["A", "Their tutor suggested it."], ["B", "The data was easy to get."], ["C", "They had seen the waste themselves."]] },
            { n: 22, stem: "What surprised them about the first week's results?", options: [["A", "Most of the waste was bread."], ["B", "Most of the waste was cooked vegetables."], ["C", "A lot of salad was wasted."]] },
            { n: 23, stem: "Which method do they agree was the most useful?", options: [["A", "the interviews with kitchen staff"], ["B", "the questionnaire"], ["C", "weighing the bins"]] },
            { n: 24, stem: "What problem did the questionnaire have?", options: [["A", "It was too long."], ["B", "One question was unclear."], ["C", "Too few people replied."]] },
            { n: 25, stem: "What will they recommend?", options: [["A", "using smaller plates"], ["B", "offering a choice of portion size"], ["C", "charging students for waste"]] },
          ],
        },
        {
          kind: "match",
          instructions: "Who will do each task? Write the correct letter, A, B or C.",
          options: [
            ["A", "Leo"],
            ["B", "Amira"],
            ["C", "both Leo and Amira"],
          ],
          items: [
            { n: 26, stem: "write the introduction" },
            { n: 27, stem: "make the charts" },
            { n: 28, stem: "contact the catering manager" },
            { n: 29, stem: "check the references" },
            { n: 30, stem: "prepare the slides" },
          ],
        },
      ],
      answers: [
        { n: 21, accept: ["c"] },
        { n: 22, accept: ["b"] },
        { n: 23, accept: ["c"] },
        { n: 24, accept: ["b"] },
        { n: 25, accept: ["b"] },
        { n: 26, accept: ["a"] },
        { n: 27, accept: ["b"] },
        { n: 28, accept: ["b"] },
        { n: 29, accept: ["c"] },
        { n: 30, accept: ["a"] },
      ],
    },

    /* ------------------------------------------------------------------ Part 4 */
    {
      id: "p4",
      title: "Part 4",
      intro: "Part 4. You will hear part of a history lecture about the international trade in natural ice.",
      script: [
        {
          voice: "am_michael",
          text: "Today I want to look at a business that has almost completely disappeared: the trade in natural ice. For most of the nineteenth century, ice cut from frozen lakes was shipped around the world, and it changed what people ate and drank.",
        },
        {
          voice: "am_michael",
          text: "The trade began with one man, Frederic Tudor, a businessman from Boston. In eighteen oh six, Tudor sent a ship full of ice to the Caribbean island of Martinique. People laughed at him. And, to be fair, the first voyage was close to a disaster. Much of the cargo melted before it could be sold, and the people who received the rest had no idea how to keep it.",
        },
        {
          voice: "am_michael",
          text: "So the big challenge was keeping ice cold. Tudor experimented with different materials. Straw and hay helped a little, but the real answer turned out to be sawdust, which the timber mills of New England were throwing away. Packed in sawdust, a cargo of ice lost far less on a long voyage. He also built ice houses at the ports he sold to: buildings with very thick walls, where ice could be stored for months.",
        },
        {
          voice: "am_michael",
          text: "Where did the ice come from? In winter, workers cut it from lakes and ponds. At first they used hand saws, which was slow. Later, they used a cutting tool, a kind of plough, pulled by horses across the ice. It cut deep lines in a grid, and the ice could then be broken into blocks. These blocks were all the same size, which mattered a great deal, because blocks of one size could be stacked tightly in a ship's hold, with very little air between them.",
        },
        {
          voice: "am_michael",
          text: "The trade grew remarkably fast. By the eighteen thirties, ships were carrying ice from Boston all the way to India. The journey took about four months, and yet a good part of the ice arrived still frozen. In the cities that received it, ice changed people's diets. Before ice, fresh fish could only be eaten near the coast. With ice, it could be sent inland by train, and it became an ordinary meal in places far from the sea.",
        },
        {
          voice: "am_michael",
          text: "So why did the trade end? There were two main reasons. First, as cities and factories grew, the lakes and rivers near them became polluted, and people began to worry about the ice they were putting in their drinks. And second, engineers were learning to make ice with machines. By the early twentieth century, mechanical refrigeration was cheaper and cleaner, and the natural ice trade was largely over.",
        },
      ],
      groups: [
        {
          kind: "gap",
          instructions: "Complete the notes below. Write ONE WORD ONLY for each answer.",
          title: "The natural ice trade",
          lines: [
            "Beginnings",
            "• Frederic Tudor, a businessman from {31}, sent ice to Martinique in 1806.",
            "• Much of the first cargo {32} before it could be sold.",
            "Keeping ice cold",
            "• Ice was packed in {33}, a waste product of timber mills.",
            "• Tudor built ice {34} with very thick walls at ports.",
            "Harvesting",
            "• A cutting tool pulled by {35} marked the ice in a grid.",
            "• All blocks were the same {36}, so they could be stacked tightly.",
            "Growth",
            "• The voyage from Boston to India took about four {37}.",
            "• Ice meant fresh {38} could be sent inland by train.",
            "Decline",
            "• Natural ice became polluted as cities and {39} grew.",
            "• Mechanical {40} was cheaper and cleaner.",
          ],
        },
      ],
      answers: [
        { n: 31, accept: ["boston"] },
        { n: 32, accept: ["melted"] },
        { n: 33, accept: ["sawdust"] },
        { n: 34, accept: ["houses"] },
        { n: 35, accept: ["horses"] },
        { n: 36, accept: ["size"] },
        { n: 37, accept: ["months"] },
        { n: 38, accept: ["fish"] },
        { n: 39, accept: ["factories"] },
        { n: 40, accept: ["refrigeration"] },
      ],
    },
  ],
};
