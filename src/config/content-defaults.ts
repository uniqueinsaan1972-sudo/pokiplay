// Default game content. Everything here can be overridden from /admin (see src/lib/content.ts).
export type Riddle = { a: string[]; hints: [string, string, string]; emoji: string };

export const DARES_DEFAULT = [
  "Do your best impression of a chicken for 10 seconds.", "Speak in a robot voice until your next turn.", "Show the last photo in your gallery (or invent a story about it).",
  "Sing the chorus of any song, off-key on purpose.", "Do 10 jumping jacks while saying the alphabet.", "Let the group pick an emoji — act it out.",
  "Compliment every player in a different accent.", "Talk without closing your mouth for 15 seconds.", "Balance something on your head for 20 seconds.",
  "Tell a two-sentence horror story about a sandwich.", "Dance like nobody's watching (everyone is watching).", "Make up a 10-second rap about the person on your left.",
  "Walk like a penguin to the other side of the room.", "Say a tongue twister three times fast.", "Pretend to be a news anchor reporting on your own snack.",
];

export const PHRASES_DEFAULT = [
  "The purple penguin plays piano at midnight", "Banana pancakes make my mondays magnificent", "Please tell the llama I said hello",
  "My robot butler burned the breakfast again", "Seven silly squirrels stole my sandwich", "Who let the cat drive the school bus",
  "Dinosaurs definitely deserve dessert", "I would like a thousand tiny tacos", "The wizard forgot his wifi password",
];

export const TUNES_DEFAULT: Record<string, string> = {
  "Twinkle Twinkle Little Star": "C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2",
  "Happy Birthday": "G4:.75 G4:.25 A4:1 G4:1 C5:1 B4:2 G4:.75 G4:.25 A4:1 G4:1 D5:1 C5:2",
  "Ode to Joy": "E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:.5 D4:2",
  "Jingle Bells": "E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:3",
  "Mary Had a Little Lamb": "E4:1 D4:1 C4:1 D4:1 E4:1 E4:1 E4:2 D4:1 D4:1 D4:2 E4:1 G4:1 G4:2",
  "Frère Jacques": "C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1 E4:1 F4:1 G4:2 E4:1 F4:1 G4:2",
};

export const TWISTERS_DEFAULT = [
  "She sells seashells by the seashore", "Peter Piper picked a peck of pickled peppers", "How much wood would a woodchuck chuck if a woodchuck could chuck wood",
  "Betty Botter bought some butter", "Red lorry yellow lorry", "Unique New York", "Six sticky skeletons", "Fuzzy Wuzzy was a bear", "Toy boat toy boat toy boat",
];

export const STARTERS_DEFAULT = ["apple", "planet", "tiger", "rocket", "garden", "melody", "pirate", "jungle", "coffee", "thunder"];

export const FILTERS_DEFAULT = [
  { id: "Noir", css: "grayscale(1) contrast(1.3)" }, { id: "Retro", css: "sepia(.8) saturate(1.4) hue-rotate(-10deg)" }, { id: "Neon", css: "saturate(2.4) hue-rotate(250deg) contrast(1.1)" },
  { id: "Pop", css: "saturate(2) contrast(1.25) brightness(1.1)" }, { id: "Dream", css: "blur(1.2px) brightness(1.15) saturate(1.3)" },
];

export const FACES_DEFAULT = ["Dramatic shock 😱", "Smug genius 😏", "Sleepy toddler 🥱", "Detective on a case 🕵️", "Soap-opera tears 😭", "Overly proud chef 👨‍🍳", "Surprised by a ghost 👻"];

export const STICKERS_DEFAULT = ["🕶️", "👑", "🎩", "🤡", "🐶", "🌈", "😈"];

export const PUZZLES_DEFAULT: [string, string][] = [
  ["🌧️🐱🐶", "Raining cats and dogs"], ["🧊🍦", "Ice cream"], ["☀️🌻", "Sunflower"], ["🐝🏠", "Beehive"], ["🔥🐶", "Hot dog"],
  ["🌙🚶", "Moonwalk"], ["🍯🌙", "Honeymoon"], ["🕷️🕸️", "Spider web"], ["🏖️🏰", "Sandcastle"], ["🐟🍟", "Fish and chips"],
  ["🎂🎈🎁", "Birthday party"], ["⭐🐟", "Starfish"], ["🌈🦄", "Rainbow unicorn"], ["🛌🐑", "Counting sheep"], ["❄️⛄", "Snowman"],
  ["🎤🌟", "Pop star"], ["🧊🧊⛸️", "Ice skating"], ["🍕⏰", "Pizza time"], ["🚀🌕", "To the moon"], ["🍎🥧", "Apple pie"],
];

export const WORDS_DEFAULT: [string, string][] = [
  ["Elephant", "🐘"], ["Brushing teeth", "🪥"], ["Surfing", "🏄"], ["Astronaut", "🧑‍🚀"], ["Playing guitar", "🎸"], ["Cooking pasta", "🍝"], ["Sleepwalking", "😴"],
  ["Monkey", "🐒"], ["Dentist", "🦷"], ["Taking a selfie", "🤳"], ["Ice skating", "⛸️"], ["Zombie", "🧟"], ["Boxing", "🥊"], ["Photographer", "📷"], ["Penguin", "🐧"],
  ["Magician", "🪄"], ["Riding a horse", "🐎"], ["Waiter", "🍽️"], ["Pirate", "🏴‍☠️"], ["Vacuuming", "🧹"],
];

export const MYSTERIES_DEFAULT: { a: string[]; hints: [string, string, string]; emoji: string }[] = [
  { a: ["clock", "a clock", "watch"], emoji: "⏰", hints: ["I have hands but can't clap.", "I tick, but I'm not a bomb.", "You check me to know when to wake up."] },
  { a: ["shadow", "a shadow"], emoji: "👤", hints: ["I follow you everywhere.", "I disappear in the dark.", "I'm longest at sunset."] },
  { a: ["echo", "an echo"], emoji: "🏔️", hints: ["I speak without a mouth.", "I only ever repeat you.", "Find me in canyons and caves."] },
  { a: ["egg", "an egg"], emoji: "🥚", hints: ["I have no doors, yet treasure hides inside.", "Crack me for breakfast.", "A chicken starts life in me."] },
  { a: ["piano", "a piano"], emoji: "🎹", hints: ["I have keys but open no locks.", "I have 88 of them.", "I'm black and white and played all over."] },
  { a: ["map", "a map"], emoji: "🗺️", hints: ["I have cities but no houses.", "I have rivers but no water.", "Follow me to find treasure."] },
  { a: ["candle", "a candle"], emoji: "🕯️", hints: ["I get shorter as I'm used.", "Birthday cakes love me.", "Make a wish, then blow me out."] },
  { a: ["sponge", "a sponge"], emoji: "🧽", hints: ["I'm full of holes but I hold water.", "I'm yellow in the cartoons.", "I live by the kitchen sink."] },
  { a: ["mirror", "a mirror"], emoji: "🪞", hints: ["I show your face but never speak.", "Break me and get bad luck.", "Look into me every morning."] },
  { a: ["umbrella", "an umbrella"], emoji: "☂️", hints: ["I go up when the rain comes down.", "I protect you but I'm often forgotten.", "Open me when it pours."] },
];

export const LINES_DEFAULT = ["I can't believe you did that", "We're going to the beach tomorrow", "Who left the door open", "That was the best pizza ever", "I never said that", "Did you hear that noise"];

export const CATS_DEFAULT: [string, string][] = [["Foods", "🍕"], ["Animals", "🦁"], ["Countries", "🌍"], ["Things in a kitchen", "🍳"], ["Jobs", "👩‍🚀"], ["Sports", "⚽"], ["Things that are cold", "🧊"], ["Clothing", "🧢"], ["Things at the beach", "🏖️"], ["Boy or girl names", "🧑"]];

export const LETTERS_DEFAULT = "ABCDEFGHIJKLMNOPRSTW";

/** Fixed (code-generated) sounds / emotions: admin can only switch them on or off. */
export const SOUND_IDS = ["Doorbell", "Siren", "Heartbeat", "Laser", "Rain", "Bird", "Phone ring", "Clock tick", "Applause"];
export const EMOTION_IDS = [
  { id: "angry", label: "Furious" }, { id: "joyful", label: "Super excited" }, { id: "sad", label: "Heartbroken" },
  { id: "scared", label: "Terrified" }, { id: "whisper", label: "Secret whisper" },
];

export const RULES_DEFAULT = {
  clapEvery: 3, jumpEvery: 5, countSeconds: 25, battleSeconds: 30, chainSeconds: 15,
  decoderSeconds: 40, mysterySeconds: 40, rushSeconds: 30, actSeconds: 45,
};

// Reverse Relay: short everyday lines to record (original, family-friendly; any language works in play).
export const RELAY_DEFAULT = [
  "Aaj chai mein cheeni kam hai", "Mujhe bhook lagi hai bohot zyada", "Chalo ek selfie le lete hain", "Yaar tum phir late ho gaye",
  "Mera phone kahan gaya", "Aaj raat pizza mangwate hain", "Kal cricket khelne chalenge", "Bhai thoda sa paani dena",
  "Meri battery aath percent reh gayi", "Maine tumhara biryani kha liya", "Sab log taali bajao", "Charger kisi ke paas hai kya",
  "Wifi ka password kya hai", "Mujhe neend aa rahi hai yaar", "Banana ne mujhe dhoka diya", "Dost ho toh aisa ho",
  "The cat is wearing my slippers", "I just saw a flying samosa", "Please don't tell my mom", "Who ate the last cookie",
  "My cousin is a secret ninja", "Let's get ice cream right now", "The pizza is getting cold", "Nobody touch my headphones",
];
