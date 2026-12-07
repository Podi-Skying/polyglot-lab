import type { ReadingTest } from "./types";

/**
 * Mock reading test 1 (Academic): three passages, forty questions, in the IELTS format. Written for
 * Polyglot Lab from general knowledge; no passage is taken from any published test or article.
 */

export const READING_1: ReadingTest = {
  id: "r1",
  title: "Reading mock test 1",
  module: "academic",
  passages: [
    /* --------------------------------------------------------------- Passage 1 */
    {
      id: "p1",
      title: "From running machine to safety bicycle",
      paragraphs: [
        "The bicycle is so familiar today that it is easy to forget how long it took to develop. For most of the nineteenth century, inventors in several countries tried to build a machine that a person could ride faster than they could walk, and many of their designs were uncomfortable, dangerous, or both.",
        "The first widely known attempt came in 1817, when Karl Drais, a forestry official in the German state of Baden, demonstrated what he called a 'running machine'. It had two wheels of equal size, a wooden frame and a bar for steering, but no pedals: the rider sat on it and pushed against the ground with his feet. On good roads, it was considerably faster than walking, and for a year or two it was fashionable among wealthy young men in Germany, France and Britain. The craze soon passed, however. The roads of the time were mostly rough, riders were accused of endangering people on the pavements, and several cities banned the machines altogether. For the next forty years, the idea was largely forgotten.",
        "It returned in France in the 1860s in the form of the velocipede, which added one crucial feature: pedals. These were fixed directly to the front wheel, so that one turn of the pedals produced one turn of the wheel. The velocipede was heavy, with a frame of iron and wooden wheels covered in iron tyres, and on the cobbled streets of European cities every bump travelled straight to the rider. In Britain, it soon became known as the 'boneshaker', a name that needed no explanation.",
        "Because the pedals turned the front wheel directly, the only way to travel further with each turn was to make that wheel bigger. By the 1870s, this logic had produced the high-wheeler, later nicknamed the 'penny-farthing' after the largest and smallest British coins of the day. Its front wheel could be well over a metre across, with a tiny wheel behind. On a smooth road, it was fast and, thanks to its rubber tyres, far more comfortable than the boneshaker. But the rider sat high above the front wheel, and hitting a stone or a hole could throw him over the handlebars head first. Riding one was mainly a sport for athletic young men; for women in the long skirts of the period, it was practically impossible.",
        "The solution came in 1885 from John Kemp Starley, an engineer in Coventry, England. His 'Rover' had two wheels of similar size, with the rider sitting between them, low enough to put both feet on the ground. The pedals were no longer attached to a wheel: they turned a toothed wheel connected by a chain to the back wheel, and the gears meant that the rider no longer needed a giant wheel to go fast. Because it was so much safer than the high-wheeler, machines of this kind were soon called 'safety bicycles', and their basic shape has hardly changed since.",
        "One more invention completed the modern bicycle. In 1888, John Boyd Dunlop, a Scottish vet living in Belfast, made air-filled tyres for his young son's tricycle, so that it would run more smoothly over the city's rough streets. Pneumatic tyres were quickly adopted by bicycle makers, and the combination of the safety design and air-filled tyres produced a machine that almost anyone could ride.",
        "The effects were remarkable. Factories in Britain, France and the United States were soon producing bicycles in enormous numbers, and as prices fell, cycling stopped being a hobby for the rich. For many workers, a bicycle meant they could live further from the factory or office, or explore the countryside at weekends. For women, its impact was greater still. Cycling gave them a degree of independence that few had known before: a woman on a bicycle could travel alone, at her own speed, wherever she chose. It also changed women's clothing, as heavy skirts gave way to shorter skirts and loose trousers that were practical on a bicycle. Cyclists were also among the first groups to campaign for better roads, years before the motor car made smooth roads a national issue.",
      ],
      groups: [
        {
          kind: "judge",
          instructions: "Do the following statements agree with the information given in the passage? Choose TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, or NOT GIVEN if there is no information on this.",
          labels: ["TRUE", "FALSE", "NOT GIVEN"],
          items: [
            { n: 1, stem: "The two wheels of Drais's running machine were different sizes." },
            { n: 2, stem: "The running machine remained popular for several decades." },
            { n: 3, stem: "The pedals of the velocipede were attached to its front wheel." },
            { n: 4, stem: "The name 'boneshaker' referred to how uncomfortable the velocipede was to ride." },
            { n: 5, stem: "The penny-farthing was the first bicycle to be produced in a factory." },
            { n: 6, stem: "High-wheelers cost more to buy than safety bicycles." },
            { n: 7, stem: "On Starley's Rover, a chain was used to turn the back wheel." },
          ],
        },
        {
          kind: "gap",
          instructions: "Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.",
          title: "The modern bicycle and its effects",
          lines: [
            "• Dunlop first made air-filled tyres for a {8} that belonged to his son.",
            "• He wanted it to travel more {9} on rough streets.",
            "• Lower prices meant that cycling became possible for {10}, not only the rich.",
            "• Women gained a new kind of {11}, as they could travel alone.",
            "• Cycling also led to changes in women's {12}.",
            "• Cyclists campaigned for better {13} before cars were common.",
          ],
        },
      ],
      answers: [
        { n: 1, accept: ["false"] },
        { n: 2, accept: ["false"] },
        { n: 3, accept: ["true"] },
        { n: 4, accept: ["true"] },
        { n: 5, accept: ["not given"] },
        { n: 6, accept: ["not given"] },
        { n: 7, accept: ["true"] },
        { n: 8, accept: ["tricycle"] },
        { n: 9, accept: ["smoothly"] },
        { n: 10, accept: ["workers"] },
        { n: 11, accept: ["independence"] },
        { n: 12, accept: ["clothing"] },
        { n: 13, accept: ["roads"] },
      ],
    },

    /* --------------------------------------------------------------- Passage 2 */
    {
      id: "p2",
      title: "Cities that make their own weather",
      lettered: true,
      paragraphs: [
        "A On a still summer evening, a cyclist riding from the centre of a large city into the surrounding countryside may notice the air growing cooler as the buildings thin out. The difference can be several degrees. Scientists have known about this effect since the early nineteenth century, and they call it the 'urban heat island': an area of a city that is noticeably warmer than the land around it, not because it receives more sunshine, but because of the way it has been built.",
        "B Part of the explanation lies in the materials of the city itself. Concrete, brick, stone and asphalt absorb a great deal of the sun's energy during the day and store it. In the countryside, much of that energy is used to evaporate water from soil and leaves, which cools the surface, much as sweat cools the skin. A city has far less exposed soil and far fewer plants, and rain runs quickly into drains instead of soaking into the ground. As a result, the difference between city and countryside is often greatest not in the afternoon but several hours after sunset, when the stored heat is slowly released back into the air. Tall buildings make matters worse by trapping this heat in narrow streets, and the engines, air conditioners and factories of a city add heat of their own.",
        "C For people who live in cities, this is more than a matter of comfort. During heatwaves, the warmest neighbourhoods may not cool down at all at night, and it is the lack of relief at night that does the most harm. The body needs cool hours to recover, and without them, the risk of illness rises sharply, especially for older people, young children and anyone with heart or breathing problems. Many of the deaths recorded during severe heatwaves have occurred in urban areas, often in the poorest districts, which tend to have the fewest trees and the most crowded housing.",
        "D The simplest response is to change the colour of the city. Dark surfaces, such as asphalt roads and black roofs, absorb most of the sunlight that falls on them, while light-coloured surfaces reflect much of it back into the sky. A roof painted white can stay many degrees cooler than a dark one on a sunny day, and the building beneath it needs less energy to cool. For this reason, a number of cities now require, or pay for, light-coloured 'cool roofs' on new buildings, and some have experimented with paler road surfaces.",
        "E Planting is another approach. Trees cool the air around them in two ways: their leaves shade the ground, and the water they release through their leaves cools the air as it evaporates. When one European city compared streets with and without large trees, it found that the tree-lined streets were noticeably cooler on hot afternoons, and the pavements beneath the trees were cooler still. Parks have a similar effect, and their cooling can be felt in the streets around them, not only inside them. Green roofs, covered in soil and low plants, can also help, although their main benefit is to the building they cover rather than to the street below.",
        "F None of these solutions is without problems. Light-coloured surfaces can reflect sunlight into the windows of neighbouring buildings or into the eyes of people walking past, and in cities with cold winters, a cool roof may slightly increase heating costs. Trees need space, water and years of care, and in dry regions, watering them can be a serious cost in itself. Most researchers therefore argue that no single measure is enough, and that cities will need a combination of approaches, chosen to suit each neighbourhood. What is clear is that the way a city is built affects its climate, and that the way it is rebuilt can change it.",
      ],
      groups: [
        {
          kind: "match",
          instructions: "The passage has six paragraphs, A–F. Which paragraph contains the following information? You may use any letter more than once.",
          options: [
            ["A", "Paragraph A"],
            ["B", "Paragraph B"],
            ["C", "Paragraph C"],
            ["D", "Paragraph D"],
            ["E", "Paragraph E"],
            ["F", "Paragraph F"],
          ],
          items: [
            { n: 14, stem: "the reason why warm nights are a particular danger to health" },
            { n: 15, stem: "how the colour of a surface affects how much heat it absorbs" },
            { n: 16, stem: "a comparison of streets with and without trees" },
            { n: 17, stem: "an explanation of why the heat island effect is often strongest after dark" },
            { n: 18, stem: "a possible disadvantage of a solution in places with cold winters" },
          ],
        },
        {
          kind: "choice",
          instructions: "Choose the correct letter, A, B, C or D.",
          items: [
            { n: 19, stem: "According to paragraph A, a city is warmer than the countryside because", options: [["A", "it receives more sunshine."], ["B", "of the way it has been built."], ["C", "it is usually further south."], ["D", "the air in it moves more quickly."]] },
            { n: 20, stem: "In paragraph B, the writer compares the countryside to the human body in order to explain", options: [["A", "how evaporation cools a surface."], ["B", "why plants need water."], ["C", "how heat is stored in materials."], ["D", "why rain runs into drains."]] },
            { n: 21, stem: "What does the writer say about green roofs?", options: [["A", "They cool the street more than trees do."], ["B", "They are too expensive for most buildings."], ["C", "They mainly benefit the building itself."], ["D", "They need more water than parks."]] },
            { n: 22, stem: "What is the writer's main conclusion in paragraph F?", options: [["A", "Cool roofs are the most effective solution."], ["B", "Cities should stop building in dry regions."], ["C", "Several approaches should be combined."], ["D", "The heat island effect cannot be reduced."]] },
          ],
        },
        {
          kind: "gap",
          instructions: "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.",
          title: "Cooling the city",
          lines: [
            "Dark surfaces absorb most of the sunlight that reaches them, while pale ones {23} much of it. A white roof also means the building below uses less {24} for cooling. Trees help by providing {25} and by releasing water, and the cooling effect of {26} reaches the streets around them as well.",
          ],
        },
      ],
      answers: [
        { n: 14, accept: ["c"] },
        { n: 15, accept: ["d"] },
        { n: 16, accept: ["e"] },
        { n: 17, accept: ["b"] },
        { n: 18, accept: ["f"] },
        { n: 19, accept: ["b"] },
        { n: 20, accept: ["a"] },
        { n: 21, accept: ["c"] },
        { n: 22, accept: ["c"] },
        { n: 23, accept: ["reflect"] },
        { n: 24, accept: ["energy"] },
        { n: 25, accept: ["shade"] },
        { n: 26, accept: ["parks"] },
      ],
    },

    /* --------------------------------------------------------------- Passage 3 */
    {
      id: "p3",
      title: "Learning to remember",
      paragraphs: [
        "Ask a group of students how they prepare for an examination, and most will describe some version of the same routine: reading their notes again, highlighting the important parts, and reading them once more. It feels productive. With each reading, the material becomes more familiar, and familiarity is easily mistaken for knowledge. Yet a large body of research in cognitive psychology suggests that rereading is one of the least effective ways to learn, and that the methods which work best often feel, at the time, as if they are not working at all.",
        "The clearest example is what psychologists call the testing effect, or retrieval practice. In a typical experiment, two groups of students study the same text. One group then reads it again, while the other closes the book and tries to write down everything they can remember. When both groups are tested a few minutes later, the rereaders often do slightly better. But when they are tested a week later, the result is reversed, and by a wide margin: the students who practised recalling the material remember considerably more. The act of pulling information out of memory, it seems, does not simply measure learning; it changes memory, making the information easier to find the next time.",
        "A second, closely related finding concerns timing. Material that is studied in several short sessions, spread over days or weeks, is remembered far longer than the same material studied for the same total time in a single session. The 'cramming' student who studies for six hours the night before an exam may pass it, but will forget most of what was learned soon afterwards. Spacing works partly because each new session requires a little forgetting first. When recall has become slightly difficult, the effort of retrieving the memory strengthens it more than an easy retrieval would.",
        "This is the paradox at the centre of the research. The conditions that make learning feel smooth, such as rereading, studying one topic at a time, and repeating something immediately, tend to produce knowledge that fades quickly. The conditions that make learning feel slow and effortful, such as testing oneself, leaving gaps between sessions, and mixing different kinds of problems together, produce knowledge that lasts. Psychologists have described these as 'desirable difficulties': obstacles that slow learning down in the short term but improve it in the long term.",
        "Why, then, do so few learners use these methods? Part of the answer is that people judge their own learning by how it feels. A page that has been read three times feels known, and a question that cannot be answered feels like a failure. In surveys, students who have just used retrieval practice frequently report that they learned less than those who reread, even when their later test results show the opposite. In my view, this misjudgement is the single greatest obstacle to better learning, because it leads people to abandon effective methods just as they are beginning to work.",
        "None of this means that every difficulty is desirable. A test on material that has never been understood in the first place is merely frustrating, and a gap between sessions so long that everything has been forgotten simply means starting again. The difficulty must be one that the learner can, with effort, overcome. Nor should the research be read as an argument for more formal examinations. The tests that help memory most are low-stakes ones: quick quizzes, flashcards, or simply trying to explain an idea without looking at one's notes. It is the act of recall, not the grade, that does the work.",
        "For teachers and learners alike, the practical lessons are surprisingly simple. Close the book and try to remember before reading again. Return to old material after a few days instead of moving on for good. Mix topics within a session. And, perhaps hardest of all, learn to accept the feeling of difficulty as a sign that learning is taking place rather than a sign that it is failing.",
      ],
      groups: [
        {
          kind: "choice",
          instructions: "Choose the correct letter, A, B, C or D.",
          items: [
            { n: 27, stem: "In the first paragraph, the writer suggests that students reread their notes because", options: [["A", "their teachers advise them to."], ["B", "it makes them feel that they are learning."], ["C", "it takes less time than other methods."], ["D", "they have not understood the material."]] },
            { n: 28, stem: "In the experiment described in the second paragraph, the students who practised recalling", options: [["A", "did better on both tests."], ["B", "did worse on both tests."], ["C", "did better on the later test only."], ["D", "did better on the first test only."]] },
            { n: 29, stem: "According to the third paragraph, spacing is effective partly because", options: [["A", "students are less tired in short sessions."], ["B", "a little forgetting makes recall more effortful."], ["C", "cramming is not allowed before exams."], ["D", "the total study time is longer."]] },
            { n: 30, stem: "What does the writer mean by 'desirable difficulties'?", options: [["A", "problems that are too hard to be useful"], ["B", "conditions that make learning feel smooth"], ["C", "challenges that slow learning at first but improve it later"], ["D", "difficult exams that students prefer"]] },
            { n: 31, stem: "What do the surveys in the fifth paragraph show?", options: [["A", "Students often misjudge how much they have learned."], ["B", "Retrieval practice is unpopular with teachers."], ["C", "Rereading improves later test results."], ["D", "Most students already use retrieval practice."]] },
          ],
        },
        {
          kind: "judge",
          instructions: "Do the following statements agree with the views of the writer? Choose YES if the statement agrees with the views of the writer, NO if the statement contradicts the views of the writer, or NOT GIVEN if it is impossible to say what the writer thinks about this.",
          labels: ["YES", "NO", "NOT GIVEN"],
          items: [
            { n: 32, stem: "Rereading is an effective way to prepare for an examination." },
            { n: 33, stem: "The way people judge their own learning is the biggest barrier to learning better." },
            { n: 34, stem: "Any task that makes learning harder will improve memory." },
            { n: 35, stem: "Formal examinations are the kind of test that helps memory most." },
            { n: 36, stem: "Retrieval practice is more effective for languages than for science." },
          ],
        },
        {
          kind: "match",
          instructions: "Complete each sentence with the correct ending, A–F.",
          options: [
            ["A", "is the act of recalling information, not the score."],
            ["B", "is a sign that learning is taking place."],
            ["C", "is likely to forget much of it soon after the exam."],
            ["D", "is merely frustrating."],
            ["E", "is the best way to remember it for a week."],
            ["F", "should be studied only once."],
          ],
          items: [
            { n: 37, stem: "A student who learns everything the night before an exam" },
            { n: 38, stem: "A test on material that was never understood" },
            { n: 39, stem: "What makes low-stakes tests helpful" },
            { n: 40, stem: "The writer believes that feeling that learning is difficult" },
          ],
        },
      ],
      answers: [
        { n: 27, accept: ["b"] },
        { n: 28, accept: ["c"] },
        { n: 29, accept: ["b"] },
        { n: 30, accept: ["c"] },
        { n: 31, accept: ["a"] },
        { n: 32, accept: ["no"] },
        { n: 33, accept: ["yes"] },
        { n: 34, accept: ["no"] },
        { n: 35, accept: ["no"] },
        { n: 36, accept: ["not given"] },
        { n: 37, accept: ["c"] },
        { n: 38, accept: ["d"] },
        { n: 39, accept: ["a"] },
        { n: 40, accept: ["b"] },
      ],
    },
  ],
};
