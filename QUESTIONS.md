# Table Talk: every question, by edition and deck

This file is the source of the app's questions. `tools/make_decks.py` reads it, fits every question to the
display (two lines a page, two pages at most) and writes `src/decks.ts`.

To prune: delete a line, or change its words, then run the tool again (see the README). Rules it checks:

- Plain letters only (printable ASCII), and short enough for two pages of the display.
- Every question in **Pick one** starts with "Would you rather".
- The headings are the deck names (their icons and colours are in `tools/palette.py`); the line that starts
  with `>` under a heading says what kind of questions the deck holds, for the back display.

All of these were written for this app. None is taken from a book, game, card deck or website.

## Silly

> Goofy ones, for big laughs

- If your shoes could talk, what would they say?
- What animal would make the worst teacher?
- Invent a new holiday. How do we celebrate?
- What is the funniest word you know?
- What would a dog put on a pizza?
- If you had a tail, what would you use it for?
- Which vegetable is the grumpiest?
- Name a brand new dinosaur. What does it eat?
- What would you do with a thousand marshmallows?
- Which animal would be funniest on roller skates?
- What sound should a giraffe make?
- If our house could walk, where would it go?
- What is the silliest way to say hello?
- What job would you give a cat?
- You are a sandwich. What kind are you?
- What should rain taste like?
- You can only walk backwards for a day. What goes wrong?
- What would a penguin pack for a trip?
- Which fruit would win a race?
- Invent a superpower that is no use at all.
- What does a ghost do on its day off?
- If cows could drive, what would they drive?
- Your pet rock runs away. Where does it go?
- What would aliens find strange about dinner?
- Which two animals should swap sounds?
- You sneeze glitter. Where is the worst place?
- What would a monster be scared of?
- What rule would a cat make for our house?
- What would spoons complain about?
- How would a sleepy robot dance?
- Invent a silly new name for socks.
- What would a fish want for its birthday?
- Gravity takes a nap for a minute. What floats away?
- What should a doorbell say instead of ding dong?
- Which animal is best at hide and seek?
- A snail gets super fast. What does it do first?
- If trees could talk, what would they gossip about?
- What would a squirrel buy at the store?
- What flavor should toothpaste never be?
- Which kitchen tool are you most like? Why?

## Pick one

> Would you rather...

- Would you rather have a rewind button or a pause button?
- Would you rather have a tail or wings?
- Would you rather live in a treehouse or on a boat?
- Would you rather be tiny or be a giant?
- Would you rather talk to animals or speak every language?
- Would you rather eat only breakfast or only dessert?
- Would you rather have a pet dragon or a pet unicorn?
- Would you rather swim like a fish or run like a cheetah?
- Would you rather always whisper or always sing?
- Would you rather have snow all year or sun all year?
- Would you rather ride a giant turtle or a tiny horse?
- Would you rather be a wizard or an astronaut?
- Would you rather have a robot helper or a magic carpet?
- Would you rather never wash dishes or never tidy up?
- Would you rather explore the ocean or outer space?
- Would you rather have hands for feet or feet for hands?
- Would you rather read minds or see the future?
- Would you rather sleep in a tent or in a castle?
- Would you rather have a slide or a trampoline in your room?
- Would you rather be the fastest or the strongest?
- Would you rather meet a dinosaur or a friendly alien?
- Would you rather eat soup with a fork or peas with a straw?
- Would you rather visit the past or the future?
- Would you rather have a talking cat or a dancing dog?
- Would you rather cook dinner once or wash up for a week?
- Would you rather have it rain popcorn or snow ice cream?
- Would you rather be a famous singer or a great inventor?
- Would you rather have a glowing nose or whistling ears?
- Would you rather live without music or without stories?
- Would you rather find a secret tunnel or a secret tower?
- Would you rather speak only in rhymes or only in questions?
- Would you rather be the oldest or the youngest in a family?
- Would you rather taste every food once or one food forever?
- Would you rather stay a kid longer or be a grown-up tomorrow?
- Would you rather ride a roller coaster or a hot air balloon?
- Would you rather grow a candy tree or a toy tree?
- Would you rather play every sport or every instrument?
- Would you rather know every joke or every fact?
- Would you rather have a giant library or a giant game room?
- Would you rather be a bird or a dolphin for a day?

## Imagine

> What if, and dream it up

- You can add one room to our house. What is it?
- You make one new rule for the whole world. What is it?
- You find a door in a tree. What is behind it?
- What would you do with a day of being invisible?
- If you ran a restaurant, what would it serve?
- You run the school for a day. What changes?
- Design a new animal. Which two animals is it?
- If you could shrink, where would you explore?
- One thing in our house can talk. What does it say?
- You can ask one animal one question. What is it?
- If you wrote a book, what would it be about?
- We get a free trip anywhere. Where do we go?
- You are the boss of the weather for a day. What happens?
- Our family gets a spaceship. Where do we fly first?
- You open a shop. What does it sell?
- You switch places with a pet for a day. What is it like?
- What would you build with a mountain of blocks?
- One food can grow on trees. Which do you choose?
- You find a remote that controls one thing. What is it?
- What would the best robot ever do for you?
- You find a treasure map. Where does it lead?
- If you could live in any time, when would it be?
- What would you put in a time capsule today?
- You wake up ten years older. What do you do first?
- You can jump into any book or movie. Which one?
- You invent an ice cream flavor. What is in it?
- Our family starts a band. What is it called?
- What would a city in the clouds look like?
- You can paint your room any way. What do you paint?
- Everyone in our family gets a superpower. Who gets what?
- You have a magic backpack. What is always in it?
- If you could breathe underwater, what would you find?
- You get your own island. What is on it?
- You plan a whole family day. What happens?
- If toys came alive at night, what would yours do?
- Your future self sends you a note. What does it say?
- Pick any view for your window. What do you see?
- You can teach everyone one thing. What is it?
- You discover a new planet. What lives there?
- Animals get to vote for a day. What do they choose?

## About you

> Getting to know each other

- Where outside do you feel happiest?
- What makes you laugh the hardest?
- What food did you used to hate but like now?
- What are you good at that nobody asks about?
- What is something you want to learn?
- Which spot in our home is best for thinking?
- What song gets stuck in your head?
- What is the best gift you ever gave?
- Who do you look up to, and why?
- What smell takes you straight back to a memory?
- What makes you feel brave?
- What are you scared to try but want to?
- What do you like most about a good friend?
- What game do you never get tired of?
- What is the first thing you remember?
- What makes a day feel special to you?
- What do you like most about yourself?
- What makes you lose track of time?
- What do people often get wrong about you?
- What helps when you feel sad?
- What do you collect, or wish you collected?
- What story could you hear again and again?
- What scared you once but does not now?
- What do you like to do when you are alone?
- What toy did you love when you were little?
- What could you teach a whole class about?
- What is the hardest thing you ever did?
- What would you like to be famous for?
- Are you a morning person or a night owl? Why?
- What family tradition do you like most?
- What would you tell your younger self?
- What small thing always improves your day?
- What have you changed your mind about?
- What did you want to be when you were six?
- Which year of your life would you live again?
- What habit are you glad you have?
- What compliment do you still remember?
- What do you wish you had more time for?
- What did you believe when you were little?
- What risk are you glad you took?

## Our day

> How today went

- What was the best part of your day?
- What made you laugh today?
- What was the hardest part of your day?
- Who were you kind to today?
- Who was kind to you today?
- What did you learn today?
- What surprised you today?
- What tasted best today?
- What are you looking forward to tomorrow?
- What made today feel long, or short?
- Who did you have the best talk with today?
- What new thing did you try this week?
- If today happened again, what would you change?
- What made you feel proud this week?
- What did you get better at this week?
- What was the most boring part of today?
- What did you wonder about today?
- What did you do today that you would do again?
- Did anything feel unfair today? What happened?
- What did you notice outside today?
- Who would you like to thank today?
- What did you see today that we did not?
- If today were weather, what kind was it?
- How was today different from yesterday?
- Give today a score out of ten. Why?
- What was the loudest moment of your day?
- What was the quietest moment of your day?
- What are you thankful for tonight?
- What did you do today that took patience?
- What do you want to dream about tonight?
- What should we do together this week?
- What did you make or build today?
- What is one word for your day?
- What did you change your mind about today?
- What did you help with today?
- What would make tomorrow great?
- What did someone say today that stuck with you?
- What did you put off today, and why?
- What is on your mind tonight?
- What went better than you expected this week?

## Big ideas

> Things to wonder about

- Can you be friends with someone very different?
- Why do you think people dream?
- What is the kindest thing a person can do?
- You can fix one problem in the world. Which one?
- What do you think animals think about?
- What does being brave mean?
- What should everyone know how to do?
- Is it ever okay to break a rule? When?
- What makes a home feel like home?
- Why does saying sorry matter?
- What do you think is out in space?
- What is the best thing about being a kid?
- What is the best thing about being a grown-up?
- What makes a good leader?
- What is hard to do but worth it?
- How can you tell someone is really listening?
- What does it mean to be fair?
- What should every kid get to do?
- What one question would you ask the whole world?
- What small thing can make a big change?
- Why do people like music?
- Should kids get to vote? Why or why not?
- What makes something beautiful?
- What is one thing our family does well?
- How can we tell when a friend needs help?
- What is the difference between a want and a need?
- What does our town need most?
- What would you tell a new kid at school?
- When is it good to be bored?
- Is it better to be smart or to be kind? Why?
- What would the world be like with no money?
- What does success mean to you?
- What is worth waiting a long time for?
- What will life be like in fifty years?
- What do you believe that most people do not?
- What makes a person wise?
- When did a mistake turn out well?
- What should people worry about less?
- What is the best advice you ever got?
- How do you decide what is right?

## Who starts

Shown when Start is pressed and no names are set. One line each, at most 20 letters.

- The youngest
- The oldest
- Whoever dealt
- Left of the dealer
- Right of the dealer
- The next birthday
- First awake today
- Most blue clothes
- Who set the table
- Last one to sit down
- Last one to laugh
- Closest to the door
- Whoever cooked
- The fullest glass
- The emptiest plate
- Closest to this bar
- Most colorful shirt
- The longest name
- The shortest name
- First hand in the air
- The dealer picks

# Friends edition

Dealt when the setting **Edition** is Friends: grown-ups around a table, for fun and for real talk. Each line is the
round in brackets ([1] Warm-up, [2] Deeper, [3] Deepest), the question, then // and the follow-up that OK reveals. A
sitting starts with Warm-up questions and goes deeper as it goes on. Never explicit.

## Memories

> The past, people and places

- [1] What was your first paid job? // What did it teach you?
- [1] What was your first car or bike like? // Where did it take you?
- [1] Which school lunch do you remember? // Did you love it or trade it?
- [1] What was the first show you saw live? // Who came with you?
- [1] What did you collect as a kid? // Do you still have any of it?
- [1] What was your childhood bedroom like? // What would you put back in it?
- [1] Which show did you never miss as a kid? // Why did it hook you?
- [1] Which family trip went most wrong? // Is it funny now?
- [1] Which teacher do you still remember? // What did they do that stuck?
- [1] Which pet from your past had the most personality? // What did it get up to?
- [1] How did you spend summer days as a kid? // Which part would you repeat?
- [1] Which birthday do you remember best? // Who made it special?
- [1] What was the first album you loved? // Where did you listen to it?
- [1] What was your first trip on your own? // What surprised you?
- [1] Which meal takes you right back to childhood? // Who made it?
- [1] What did you wear back then that makes you laugh now? // Would you wear it again?
- [2] Which old friendship do you miss? // What would you say to them now?
- [2] When did you first feel grown up? // What had just happened?
- [2] Which place shaped who you became? // What did it give you?
- [2] Which decision changed your path most? // What led you to it?
- [2] Who believed in you before you did? // What did they see in you?
- [2] What small moment has stayed with you? // Why do you think it stuck?
- [2] Which move or fresh start was hardest? // What helped you settle in?
- [2] What did your family table teach you? // What do you still carry from it?
- [2] Who taught you a lot without trying? // What did you pick up?
- [2] What was your best year so far? // What made it so good?
- [2] What did you want most at sixteen? // Did you get it?
- [2] Which ordinary day would you live again? // What was in it?
- [2] When did you first feel homesick? // How did you get through it?
- [2] Which childhood tradition do you still keep? // Why has it lasted?
- [2] What did you once fear that now seems small? // What changed?
- [2] Which house rule did you break most as a kid? // Did you get caught?
- [3] Which moment would you love to relive? // What would you notice this time?
- [3] What did you once get wrong about yourself? // When did you see it?
- [3] Which conversation changed how you saw something? // Who was it with?
- [3] What turning point did you not see coming? // How did it change you?
- [3] When did someone's trust mean a lot to you? // How did you live up to it?
- [3] What are you quietly proud of that few people know? // Why keep it quiet?
- [3] What did you leave behind that you still miss? // Could any of it come back?
- [3] What kindness from a stranger do you remember? // Did you pass it on?
- [3] What did you need to hear years ago? // Who could you say it to now?
- [3] What hard time are you now thankful for? // What did it give you?
- [3] When did you surprise yourself? // What did it show you?
- [3] Who in your life deserves a thank you? // What would you say?
- [3] What lesson took you longest to learn? // What finally taught it?
- [3] What do you understand now about the people who raised you? // When did that click?
- [3] How have you changed most since you were twenty? // What brought that on?
- [3] What story about you do others love to tell? // How do you tell it?

## Values

> What matters and how we live

- [1] Which small kindness do you appreciate most? // When did you last see one?
- [1] Which bit of good manners matters most to you? // Who taught it to you?
- [1] What makes someone easy to trust? // How quickly can you tell?
- [1] What rule do you live by every day? // Where did it come from?
- [1] What do you always do for a guest? // Where did you learn it?
- [1] What makes a good neighbor? // Are you one?
- [1] Early, on time or late: which are you? // Is that a value or a habit?
- [1] What makes a friend feel like family? // Who is that for you?
- [1] What small habit says a lot about a person? // What does yours say?
- [1] What is a good way to say sorry? // Which way works on you?
- [1] Which chore do you secretly enjoy? // What does it do for you?
- [1] What do you spend on without guilt? // What will you never spend on?
- [1] Who is the most generous person you know? // What do they do?
- [1] What quality do you notice first in people? // What does it tell you?
- [1] What old-fashioned idea do you still like? // Where does it show up?
- [1] What do you refuse to rush? // What happens when you do?
- [2] What will you never compromise on? // Why does it matter so much?
- [2] What does fair look like in a shared home? // Where does it get tricky?
- [2] When is honesty hard for you? // What helps?
- [2] What does being a good friend ask of you? // Where could you do more?
- [2] When did you change your mind about someone? // What did it take?
- [2] Which value did your family give you? // How does it show now?
- [2] When is it right to forgive? // What makes it easier?
- [2] What do you owe the people who help you? // How do you repay it?
- [2] What does respect look like day to day? // Who shows it best?
- [2] How do you decide when to speak up? // When did it go well?
- [2] What is the difference between kind and nice? // Which do people need more?
- [2] What does enough mean to you? // How do you know you have it?
- [2] What would you stand up for when it is hard? // Has it been tested?
- [2] How do you like to be told you are wrong? // Do you do that for others?
- [2] Patience, curiosity or calm: which do you want more of? // What would help?
- [2] Who is hard for you to understand? // What helps you listen?
- [3] What do you want to be known for? // What would you do to earn it?
- [3] What matters more now than ten years ago? // What shifted it?
- [3] When did your values cost you something? // Would you choose it again?
- [3] What does a life well lived look like? // Who comes close?
- [3] What belief have you changed your mind about? // What moved you?
- [3] What do you hope to pass on to the next generation? // Who is it for?
- [3] What does loyalty mean to you? // Where is its limit?
- [3] What is the kindest thing anyone has done for you? // How did it change you?
- [3] How do you want to treat strangers? // What gets in the way?
- [3] What would you do differently if no one could find out? // What does that tell you?
- [3] How do you hope people feel around you? // What helps that happen?
- [3] What is worth giving something up for? // What have you given up?
- [3] What does home mean beyond a building? // Who makes it for you?
- [3] What do you wish more people practiced? // Do you practice it?
- [3] Whose approval do you still want? // What would change without it?
- [3] What do you want to do better as a person? // What is one small step?

## What if

> Imagine it, grown-up style

- [1] You get a free weekend anywhere. Where do you go? // Who comes with you?
- [1] You master one skill overnight. Which one? // What do you do first?
- [1] You run a tiny cafe. What is the signature dish? // What is the cafe called?
- [1] You live in any city for a year. Which one? // What do you do there?
- [1] A holiday is named after you. What is it for? // How do people celebrate?
- [1] Which fictional place would you visit? // What would you do first?
- [1] You design your dream porch. What is on it? // Who is sitting there?
- [1] You try any job for a day. Which one? // What would surprise you?
- [1] You get one extra hour each day. How do you use it? // What would you drop first?
- [1] You add one tradition to your year. What is it? // Who would join in?
- [1] You write the soundtrack to your week. First song? // What mood does it set?
- [1] You bring back one thing you lost. Which? // Why did you miss it?
- [1] You are famous for one odd thing. What is it? // How did it happen?
- [1] You open a bookshop. What is in the window? // Who is the first customer?
- [1] You speak one more language tomorrow. Which? // Where do you use it first?
- [1] You pick the view from your desk. What is it? // What sounds come with it?
- [2] You can redo one decision. Which one? // What do you hope would change?
- [2] What if you grew up in another country? // What would be different?
- [2] You can ask your future self one thing. What? // What answer do you hope for?
- [2] Anyone from history sits next to you at dinner. Who? // What do you order for them?
- [2] You get a free year. How do you spend it? // What do you leave behind?
- [2] You relive one age for a year. Which one? // What do you do differently?
- [2] What if your phone vanished for a month? // What would you do first?
- [2] You sit in on one day of history. Which day? // What would you watch for?
- [2] You teach one class. What is it? // Who signs up?
- [2] You swap lives with a friend for a week. Whose? // What would you learn?
- [2] You start a small community project. What is it? // Who do you ask to help?
- [2] You can undo one invention. Which one? // What would we lose?
- [2] You skip ahead five years. What do you hope to see? // What do you want to have started?
- [2] You give a talent to a friend. Which one? // Why would it suit them?
- [2] You design a perfect town. What is at its center? // What is always open?
- [2] You get an honest answer to one question. What? // Would you really want it?
- [3] Picture a good ordinary day ten years from now. What is in it? // What can start today?
- [3] Everyone on earth picks up one habit. Which should it be? // Do you have it?
- [3] You leave a letter for a stranger. What does it say? // Who might need it?
- [3] You can drop one worry for good. Which? // What would fill the space?
- [3] You can give your younger self one gift. What is it? // Why would it help?
- [3] You get one conversation over again. Which one? // What do you say this time?
- [3] You fix one thing in your town. What? // What is the first step?
- [3] You spend a year helping with something. What? // Who do you help?
- [3] You have one wish for someone you love. What? // Why that wish?
- [3] What if you were braver for a week? // What would you try first?
- [3] You write a book about how you live. What is the title? // What is chapter one?
- [3] You put one value on a billboard. Which one? // Who needs to see it?
- [3] Your life so far is a movie. What kind is it? // What kind should the sequel be?
- [3] You start adult life over at eighteen. What do you keep? // What do you change?
- [3] You give someone a whole day. Who gets it? // What do you do together?
- [3] You can overhear friends talk about you. Do you listen? // What do you hope to hear?

## Work

> Work, craft and goals

- [1] What part of your work do you enjoy most? // Why that part?
- [1] What tool could you not work without? // What did you use before it?
- [1] What is the best thing you ever made? // What made it your best?
- [1] What did you want to be when you grew up? // How close did you get?
- [1] What skill did you pick up by accident? // How do you use it?
- [1] Who was your best boss or mentor? // What did they do right?
- [1] What does your dream workday look like? // What piece can you have now?
- [1] What do you love getting good at? // What keeps you at it?
- [1] What is the oddest thing you were ever paid to do? // Would you do it again?
- [1] What helps you focus? // What always breaks it?
- [1] What small win did you have this week? // What made it happen?
- [1] Which job surprised you most? // What did you learn there?
- [1] What would you study just for fun? // Where would you start?
- [1] What work tires you in a good way? // When did it last happen?
- [1] What hobby are you proud of? // How did you start it?
- [1] What is your best work habit? // Who did you pick it up from?
- [2] How has your idea of success changed? // What changed it?
- [2] What goal are you working toward? // What is the next step?
- [2] What mistake at work taught you the most? // What would you tell others?
- [2] What skill do you want to build this year? // How will you practice it?
- [2] Who do you admire in your field? // What do they do well?
- [2] When did you last feel in flow? // What was going on?
- [2] What would you do with more freedom at work? // What holds it back?
- [2] What career risk are you tempted by? // What makes it scary?
- [2] How do you handle a hard day at work? // What helps you reset?
- [2] What part of your work would surprise people? // What do they picture instead?
- [2] What part of your work do you avoid? // What would make it easier?
- [2] How do you know when work is going well? // And when it is not?
- [2] What feedback changed how you work? // How did it feel at first?
- [2] Which team did you love working with? // What made it click?
- [2] What would you build if you had help? // Who would you ask?
- [2] What does rest do for your work? // How do you rest well?
- [3] Where would the other path have taken you? // Do you ever wonder?
- [3] What would you try if you were not afraid? // What is one small first step?
- [3] How do you balance ambition and being present? // Where do you lean now?
- [3] What does your best work say about you? // Who should see it?
- [3] What would you do for work if money did not matter? // How far is that from now?
- [3] When did you take a chance on yourself? // What made you trust it?
- [3] Who are you still trying to prove something to? // What would be enough?
- [3] What are you building that will outlast you? // Who will it help?
- [3] What would feel meaningful at the end of a career? // What in your work points there now?
- [3] What have you outgrown? // When did you notice?
- [3] What has your craft taught you about patience? // Where do you still lack it?
- [3] What goal did you let go of? // Do you feel at peace with it?
- [3] Who near you is better than you at something? // What could you learn from them?
- [3] What did you stop doing that made you better? // What did it free up?
- [3] What dream have you not told many people? // Who would you tell first?
- [3] What would make you proud a year from now? // What can you start this week?

## Hot takes

> Playful opinions to argue about

- [1] Which food is the most overrated? // What should take its place?
- [1] What food combo sounds wrong but is right? // Prove it.
- [1] Is breakfast for dinner better than dinner? // What would you make?
- [1] Which season is the worst? // Defend your answer.
- [1] Is a hot dog a sandwich? // Where do you draw the line?
- [1] Which holiday is the most overrated? // How would you fix it?
- [1] What is the most useless kitchen gadget? // Do you own one?
- [1] Cats or dogs, and why are you right? // Which one would you be?
- [1] What pizza topping do people pretend to hate? // Would you order it now?
- [1] What smell is secretly the best? // Where do you find it?
- [1] What is the worst rule in any board game? // How would you change it?
- [1] Which movie does everyone love but you? // Why are they wrong?
- [1] What song is impossible not to sing along to? // Sing the first line.
- [1] Which chore should be banned forever? // Who would do it instead?
- [1] What is the right way to load a dishwasher? // Who here does it wrong?
- [1] Which way should the toilet roll hang? // Will you fight about it?
- [2] Which popular habit is a waste of time? // Do you still do it?
- [2] What advice everyone gives is actually bad? // What would you say instead?
- [2] What do people spend too much money on? // What do you overspend on?
- [2] Which job is harder than people think? // How do you know?
- [2] What should be taught in school but is not? // Who should teach it?
- [2] What do people pretend to enjoy? // Do you pretend too?
- [2] Which rule of good manners should go? // Which should come back?
- [2] Is it rude to recline your seat on a plane? // Would you ask first?
- [2] What trend do you hope never comes back? // Did you take part?
- [2] Should kids be paid for chores? // Were you?
- [2] What makes a party good or bad? // What was the best one?
- [2] What skill should everyone have by thirty? // Do you have it?
- [2] What is overrated about being a grown-up? // What is underrated?
- [2] What compliment misses the point? // What should people say instead?
- [2] Which town is better than its reputation? // What do people miss?
- [2] What is the best decade for music? // Name a song to prove it.
- [3] What do most people get wrong about happiness? // What do you get right?
- [3] Is it better to be liked or respected? // Which are you aiming for?
- [3] What common goal is not worth chasing? // What is worth it instead?
- [3] What is a rule you were raised with that you dropped? // What made you drop it?
- [3] Which is braver, starting over or staying put? // When did you do one?
- [3] What do people worry about too much? // What deserves more worry?
- [3] What is the most overrated sign of success? // What is the real sign?
- [3] Is it better to know many people or a few well? // Which do you have?
- [3] What belief of yours would surprise this table? // Why do you hold it?
- [3] Can a friendship survive one big lie? // What would it take?
- [3] Does luck matter more than hard work? // Where has luck helped you?
- [3] What is a hill you would happily stand on alone? // How long have you held it?
- [3] What should people stop apologizing for? // What should they apologize for?
- [3] Should you always tell a friend the truth? // When did you hold back?
- [3] What do people often regret too late? // How do you avoid it?
- [3] What good advice did you ignore? // Would you ignore it again?

# Couples edition

Dealt when the setting **Edition** is Couples: warm conversation for two, by candlelight. The lines are written as
in Friends: the round in brackets, the question, then // and the follow-up that OK reveals. Thoughtful and kind,
never explicit or flirty: the party and date-night games are another app's.

## Our story

> How you met and got here

- [1] What was your first impression of each other? // How has it changed?
- [1] Who noticed whom first? // What gave it away?
- [1] What do you remember about our first date? // What would you do differently?
- [1] What song reminds you of us? // Where were we when we heard it?
- [1] What is the best trip we have taken? // What made it ours?
- [1] What is the funniest moment we shared? // Why does it still make us laugh?
- [1] What place should we go back to? // What would we do there?
- [1] What is the best gift we gave each other? // What made it right?
- [1] What were we both wearing the day we met? // Who remembers it better?
- [1] What was the first meal we cooked together? // How did it turn out?
- [1] What did your family think of me at first? // When did that change?
- [1] Which photo of us do you like best? // What happened just before it?
- [2] When did you know this was something real? // What was happening?
- [2] How have we grown since we met? // What helped us grow?
- [2] What challenge did we beat together? // What got us through?
- [2] What did you tell your friends about me at first? // What did they say back?
- [2] What was our first real disagreement about? // What did it teach us?
- [2] When did you first feel at home with me? // Where were we?
- [2] What surprised you most once we got close? // Was it a good surprise?
- [2] Which year of ours would make the best film? // Who would play us?
- [2] What did we give up to be together? // Was it worth it?
- [2] What was our hardest goodbye? // How did we get through it?
- [2] What tradition did we start without meaning to? // When did it stick?
- [2] Which moment of ours would you live again? // What would you savour most?
- [3] What risk did we take that paid off? // What if we had not?
- [3] What do you want to remember about this year? // How will we keep it?
- [3] What would our younger selves be surprised by today? // What would make them proud?
- [3] What would you tell us on our first date? // What would we need to hear?
- [3] When did you choose us, deep down? // What made you sure?
- [3] What chapter of our story changed us most? // How are we different now?
- [3] Which of our old plans are you glad fell through? // What came instead?
- [3] Which turning point almost went the other way? // What do you think saved it?
- [3] What do you want our story to be known for? // Who should hear it?
- [3] What did you once worry about that never happened? // When did you let it go?
- [3] What did I bring into your life that was missing? // When did you notice?
- [3] If our story had a title, what would it be? // What would chapter one be called?

## Every day

> Your days and the small things

- [1] What small habit of mine makes you smile? // Did you think I knew?
- [1] Which meal could we cook in our sleep? // Who does which part?
- [1] What joke is only ours? // How did it start?
- [1] What is our perfect lazy Sunday? // What do we do first?
- [1] What would a guest learn from a day in our kitchen? // What would surprise them?
- [1] What do you love about our home? // Which corner is yours?
- [1] What do we agree on without talking? // When did we find out?
- [1] What skill of mine impresses you? // When did you first see it?
- [1] Who wins the fight for the blanket? // Is it a fair fight?
- [1] What chore do you secretly not mind? // Which one would you trade away?
- [1] What do we always run out of? // Whose fault is it?
- [1] Which job at home is mine, no question? // How did that happen?
- [2] What do I do that makes you feel cared for? // How do you notice it?
- [2] What do we do differently that works for us? // How did we figure it out?
- [2] What small ritual of ours do you treasure? // When did it begin?
- [2] Which part of the week do you look forward to with me? // Why that part?
- [2] What does home feel like with me? // Which part is most us?
- [2] What do I do that you now do too? // When did you notice?
- [2] What do we bicker about that is secretly funny? // Who usually gives in?
- [2] What part of our morning do you like most? // What would make it better?
- [2] What do I say that always calms you down? // When did it start working?
- [2] What small thing could I do more often? // Why does it matter to you?
- [2] Which of our routines would you never give up? // What would we lose?
- [2] What do you notice about me that others miss? // When did you first see it?
- [3] What ordinary day with me do you remember best? // What made it stick?
- [3] When does an everyday moment feel special? // How could we have more of them?
- [3] What do I do that makes a hard day easier? // Do I know I do it?
- [3] What would you miss most if our days changed? // How do we keep it?
- [3] How do you want our evenings to feel? // What is one thing to change?
- [3] What do we do together that recharges you? // How often do we need it?
- [3] Which habit of ours makes us strong? // How did we build it?
- [3] When do you feel most yourself at home? // What helps you get there?
- [3] What do you carry that I could take some of? // Where would I start?
- [3] What small kindness should we never skip? // Why that one?
- [3] How do we look after each other when we are tired? // What could we do better?
- [3] What should we stop doing on busy days? // What would we do instead?

## Dreams

> Plans, hopes and the life ahead

- [1] Where should our next trip be? // What is the first thing we do there?
- [1] What would we do with a free week and no plans? // Who would plan it anyway?
- [1] What skill should we learn together? // Who would be better at it?
- [1] What would our dream kitchen have in it? // What would we cook first?
- [1] What city would we live in for a year? // What would we miss from home?
- [1] What would we name a boat if we had one? // Where would we sail it?
- [1] What should we try this month that we never have? // What is stopping us?
- [1] What event would we love to see together? // How far would we travel for it?
- [1] What pet would we get if we had room? // What would we name it?
- [1] What adventure is on your list that I do not know about? // Should it be on ours?
- [1] What would a perfect birthday look like for you? // Who would be there?
- [1] What would we grow if we had a big garden? // Who would do the digging?
- [2] What dream of mine do you want to help with? // How could you help?
- [2] What plan have we not made yet? // What is holding us back?
- [2] What do you want our home to feel like in five years? // What is one step now?
- [2] What do you hope we do more of next year? // What would make room for it?
- [2] What goal of yours should I know more about? // How can I cheer you on?
- [2] What would a brave year look like for us? // What scares you about it?
- [2] What are we saving up for, really? // Is it still what we want?
- [2] What would we do if money were no worry? // What could we do now anyway?
- [2] What place would you want to call home one day? // What draws you there?
- [2] What dream did you set aside that we could pick up? // What would it take?
- [2] What could we learn from the couples we admire? // Which ones?
- [2] What tradition do you want us to start? // When could it begin?
- [3] Where do you see us in ten years? // What is one step toward it?
- [3] What would you give up for more time together? // Is it worth trying?
- [3] What do you hope for us when we are old? // What does a quiet evening look like?
- [3] What do you hope we never stop doing? // How do we protect it?
- [3] What does a good life together mean to you? // Are we living it now?
- [3] What will our older selves thank us for starting now? // Can we start this week?
- [3] What do you want people to feel in our home? // How do we make that happen?
- [3] What do you want us to have done together by the end? // What should come first?
- [3] What future worry could we face better together? // What would help?
- [3] What part of you do you hope I help grow? // How could I help?
- [3] What promise would you make about our future? // Can you keep it?
- [3] What dream of ours matters more than any plan? // How do we keep it alive?

## Just us

> What you are like together

- [1] What three words describe us as a pair? // Which one is most true today?
- [1] What do we do that makes other people laugh? // Do we do it on purpose?
- [1] Which of us would last longer on a desert island? // What would the other do?
- [1] What song should play when we walk into a room? // Who picked it?
- [1] What are we a great team at? // What are we terrible at together?
- [1] Which animal pair are we most like? // Who is which?
- [1] What about me makes you laugh every time? // Should I keep doing it?
- [1] What would our team name be? // What would we compete in?
- [1] What will we never agree on? // Does it matter?
- [1] What is my most me thing to say? // Can you do the voice?
- [1] What compliment of mine do you remember? // When did I say it?
- [1] What do we both get excited about? // Who gets more excited?
- [2] What do you admire most in me? // Have you told me before?
- [2] What have you learned from me? // What have I picked up from you?
- [2] When do you feel most connected to me? // What makes that happen?
- [2] What do we do well when a problem hits? // How did we learn it?
- [2] What do I still misunderstand about you? // What would help me get it?
- [2] What do I do that you find brave? // Could you do it too?
- [2] How do you like to be comforted? // Do I get it right?
- [2] What do you wish I asked you about more? // Can I ask now?
- [2] When did I last surprise you in a good way? // What did it say about me?
- [2] What is easier because we are together? // What is harder?
- [2] What do you need more of from me lately? // What would it look like?
- [2] What makes you trust me? // When did that begin?
- [3] What is the best thing about being with me? // When do you feel it most?
- [3] What do we never talk about that we should? // Could we start now?
- [3] What strength of mine do you rely on? // Do I know how much?
- [3] What moment made you proud of me? // Did I know it?
- [3] What part of you do I see most clearly? // What part do I miss?
- [3] What did you think love would be like before us? // How is it different?
- [3] What has stayed the same in us that you love? // What has changed for the better?
- [3] What are you grateful for in me today? // Can you say it now?
- [3] What do you love about who we are together? // What would you never change?
- [3] What do you want me to know that you rarely say? // Why is it hard to say?
- [3] What do you love about how we make peace after a quarrel? // What could we do better?
- [3] What does feeling safe with me look like? // What helps it most?
