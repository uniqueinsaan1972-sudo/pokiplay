import type { AccentKey, Category, GameMeta } from "@/types";

export const CATEGORIES: { id: Category; color: AccentKey; emoji: string; blurb: string }[] = [
  { id: "Touch", color: "aqua", emoji: "👆", blurb: "Taps, holds & reflexes" },
  { id: "Voice", color: "violet", emoji: "🎤", blurb: "Talk, copy & perform" },
  { id: "Brain", color: "blue", emoji: "🧠", blurb: "Think, listen & solve" },
  { id: "Word", color: "orange", emoji: "🔤", blurb: "Words, chains & emoji" },
  { id: "Party", color: "coral", emoji: "🎉", blurb: "Loud, silly & together" },
  { id: "Battle", color: "yellow", emoji: "⚔️", blurb: "Head-to-head speed" },
];

export const GAMES: GameMeta[] = [
  {
    id: "finger-picker", title: "Finger Picker + Dare", tagline: "Everyone touches. One gets the dare.",
    desc: "Everybody rests a finger on the screen. After a countdown, the phone picks one finger at random and that player gets a dare.",
    category: "Touch", color: "aqua", min: 2, max: 8, minutes: 5, emoji: "👆", extras: ["🎯", "🔥", "😈"], motif: "rings",
    permissions: [], oneShot: true, rounds: 1, botMax: 6, tag: "popular",
    howTo: ["Everyone places one finger on the screen at the same time.", "Keep holding — a 3-2-1 countdown starts when 2+ fingers are down.", "The phone picks one finger. That player does the dare.", "Mark the dare as done (+10) or skipped (0)."],
  },
  {
    id: "ai-voice-copy", title: "AI Voice Copy", tagline: "Copy the robot. Funnier = better.",
    desc: "A playful AI voice reads a phrase with a wild pitch. Repeat it as closely as you can — your mic scores the match.",
    category: "Voice", color: "violet", min: 1, max: 8, minutes: 6, emoji: "🦜", extras: ["🎤", "🎶", "🤖"], motif: "waves",
    permissions: ["mic", "audio"], rounds: 2, botMax: 8, tag: "new",
    howTo: ["Press Hear it to listen to the AI voice.", "Press Record and say the phrase back.", "Speech recognition compares your words to the phrase.", "No mic? Friends rate your copy with stars instead."],
  },
  {
    id: "reverse-audio", title: "Reverse Audio Guessing", tagline: "A tune, played backwards. Name it!",
    desc: "A famous tune is rendered backwards right on your device. Can you guess what it is from the reversed sound?",
    category: "Brain", color: "blue", min: 1, max: 8, minutes: 6, emoji: "⏪", extras: ["🎧", "🔊", "🎼"], motif: "stripes",
    permissions: ["audio"], rounds: 2, botMax: 20,
    howTo: ["Press Play to hear the tune in reverse.", "Replay as often as you like.", "Pick the correct song from four options.", "Each correct answer is worth 10 points."],
  },
  {
    id: "count-action", title: "Count & Action Challenge", tagline: "Count up. Clap, jump, don't slip.",
    desc: "Count out loud. Multiples of 3 mean clap, multiples of 5 mean jump, both means celebrate. Keep your rhythm!",
    category: "Party", color: "coral", min: 2, max: 8, minutes: 5, emoji: "🔢", extras: ["👏", "🤸", "🎉"], motif: "burst",
    permissions: [], rounds: 2, botMax: 60,
    howTo: ["A number appears — do the right action fast.", "Multiple of 3 → Clap. Multiple of 5 → Jump.", "Multiple of both → Both! Otherwise just say it.", "Wrong action costs 5 points. You have 25 seconds."],
  },
  {
    id: "word-chain", title: "Word Chain Challenge", tagline: "Last letter becomes the next first.",
    desc: "Players take turns adding a word that starts with the last letter of the previous word. No repeats, no stalling.",
    category: "Word", color: "orange", min: 2, max: 8, minutes: 8, emoji: "🔗", extras: ["🔤", "✍️", "⏳"], motif: "zigzag",
    permissions: [], rounds: 3, botMax: 8, tag: "popular",
    howTo: ["See the last word in the chain.", "Type a word starting with its last letter.", "Words must be 3+ letters and can't repeat.", "You get 15 seconds. Longer words score more."],
  },
  {
    id: "camera-filter", title: "AI Camera Filter Challenge", tagline: "Pose for the filter, win the room.",
    desc: "Get a silly filter and a face to pull. Snap your best take and let your friends rate it.",
    category: "Party", color: "coral", min: 2, max: 8, minutes: 7, emoji: "📸", extras: ["🤳", "✨", "🕶️"], motif: "blobs",
    permissions: ["camera"], rounds: 1, botMax: 10, tag: "new",
    howTo: ["Allow the camera (it never leaves your device).", "Follow the challenge prompt and pick a sticker.", "Press Snap within 20 seconds.", "Friends give 1–5 stars. Points = stars × 2."],
  },
  {
    id: "number-battle", title: "Number Battle", tagline: "Which side is bigger? Think fast.",
    desc: "Two sums face off. Tap the bigger one before the clock runs out. Build streaks, crush your friends.",
    category: "Battle", color: "yellow", min: 2, max: 8, minutes: 4, emoji: "⚔️", extras: ["🧮", "💥", "🏆"], motif: "grid",
    permissions: [], rounds: 2, botMax: 80, tag: "popular",
    howTo: ["Two calculations appear side by side.", "Tap the one with the bigger result.", "+10 per correct answer, −5 per mistake.", "You have 30 seconds per turn."],
  },
  {
    id: "emoji-decoder", title: "Emoji Decoder", tagline: "Crack the emoji code.",
    desc: "Short emoji strings hide words and phrases. Decode as many as you can before the timer ends.",
    category: "Word", color: "orange", min: 1, max: 8, minutes: 5, emoji: "🧩", extras: ["🤔", "😎", "💡"], motif: "dots",
    permissions: [], rounds: 2, botMax: 20,
    howTo: ["Look at the emoji puzzle.", "Pick the right meaning from four options.", "Correct answers score 10, fast ones score more.", "You have 40 seconds for 5 puzzles."],
  },
  {
    id: "memory-master", title: "Memory Master", tagline: "Watch. Remember. Repeat.",
    desc: "Tiles light up in a pattern that grows every level. Repeat it perfectly — one mistake ends your turn.",
    category: "Touch", color: "aqua", min: 1, max: 8, minutes: 5, emoji: "🧠", extras: ["🎴", "💡", "🔁"], motif: "grid",
    permissions: ["audio"], rounds: 2, botMax: 40,
    howTo: ["Watch the tiles light up.", "Tap them in the same order.", "Each level adds one more tile.", "One wrong tap ends your turn. Score = levels cleared × 5."],
  },
  {
    id: "sound-detective", title: "Sound Detective", tagline: "Close your eyes. What was that?",
    desc: "Mystery sounds are synthesised live on your device. Listen carefully and identify each one.",
    category: "Brain", color: "blue", min: 1, max: 8, minutes: 5, emoji: "🕵️", extras: ["🔔", "👂", "🔎"], motif: "waves",
    permissions: ["audio"], rounds: 2, botMax: 20,
    howTo: ["Press Play to hear a mystery sound.", "You can replay it.", "Choose what you heard.", "Correct = 10 points. Three sounds per turn."],
  },
  {
    id: "tongue-twister", title: "Tongue Twister Battle", tagline: "Say it fast. Say it right.",
    desc: "Race through classic tongue twisters. Your mic checks every word — or let friends judge the slips.",
    category: "Voice", color: "violet", min: 2, max: 8, minutes: 6, emoji: "👅", extras: ["🌀", "🗣️", "😵‍💫"], motif: "zigzag",
    permissions: ["mic"], rounds: 2, botMax: 10,
    howTo: ["Read the twister.", "Press Start — then say it clearly within 15 seconds.", "Speech recognition scores accuracy.", "No mic? Friends pick Perfect, Slips or Tangled."],
  },
  {
    id: "act-guess", title: "Act & Guess", tagline: "No words. Just drama.",
    desc: "Act out a secret word without speaking while everyone else guesses. Charades with a timer.",
    category: "Party", color: "coral", min: 3, max: 8, minutes: 8, emoji: "🎭", extras: ["🙈", "🤣", "🎬"], motif: "burst",
    permissions: [], rounds: 1, botMax: 15,
    howTo: ["Actor holds the button to see the secret word.", "Act it out — no talking!", "Tap 'Got it!' and pick who guessed right.", "Guesser +10, actor +5. Beat the 45-second clock."],
  },
  {
    id: "reaction-race", title: "Reaction Race", tagline: "Wait for green. Tap!",
    desc: "The screen turns green at a random moment. The fastest finger wins. Jump the gun and you're out.",
    category: "Battle", color: "yellow", min: 2, max: 8, minutes: 3, emoji: "🏁", extras: ["⚡", "⏱️", "🥇"], motif: "stripes",
    permissions: [], rounds: 3, botMax: 15,
    howTo: ["Wait while the screen is red.", "When it turns green, tap as fast as you can.", "Tapping too early is a false start (0 points).", "Faster reactions earn more points."],
  },
  {
    id: "mystery", title: "Guess the Mystery", tagline: "Fewer clues, more points.",
    desc: "Riddle-style mysteries reveal one clue at a time. Solve it early and score big.",
    category: "Brain", color: "blue", min: 1, max: 8, minutes: 6, emoji: "🔮", extras: ["🗝️", "❓", "🕯️"], motif: "rings",
    permissions: [], rounds: 2, botMax: 10, tag: "added",
    howTo: ["Read the first clue.", "Type a guess or reveal another clue.", "10 → 7 → 4 → 2 points as clues are revealed.", "40 seconds per mystery."],
  },
  {
    id: "emotion-voice", title: "Emotion Voice Challenge", tagline: "Say it like you mean it.",
    desc: "Deliver a line in a specific emotion. On-device voice analysis rates volume, energy and pitch.",
    category: "Voice", color: "violet", min: 2, max: 8, minutes: 6, emoji: "😡", extras: ["😭", "🎙️", "🤩"], motif: "blobs",
    permissions: ["mic"], rounds: 2, botMax: 10, tag: "new",
    howTo: ["See the line and the emotion.", "Press Record and deliver it for 4 seconds.", "Voice analysis runs locally on your device.", "Friends can overrule the score if it feels unfair."],
  },
  {
    id: "category-rush", title: "Category Rush", tagline: "Name them all before time's up.",
    desc: "A category and a letter appear. Type as many matching words as you can in 30 seconds.",
    category: "Word", color: "orange", min: 1, max: 8, minutes: 5, emoji: "🏷️", extras: ["⚡", "📝", "🍕"], motif: "dots",
    permissions: [], rounds: 2, botMax: 40, tag: "added",
    howTo: ["See the category and the starting letter.", "Type a word and press Enter.", "Words must start with the letter and can't repeat.", "5 points per word, +2 for long words."],
  },
  {
    id: "reverse-relay", title: "Reverse Relay", tagline: "Say it. Hear it backwards. Decode it.",
    desc: "One player records a line while the other is out of the room. The guesser hears it reversed, copies the weird sounds, and the phone flips their copy back, so it should sound like the real line!",
    category: "Voice", color: "coral", min: 2, max: 8, minutes: 6, emoji: "🔁", extras: ["🎙️", "⏪", "🤯"], motif: "zigzag",
    permissions: ["mic", "audio"], rounds: 1, botMax: 5, tag: "new",
    howTo: ["The speaker records a short line while the guesser waits outside.", "The guesser hears it backwards and copies the sounds into the mic.", "The phone flips the copy back — if it sounds like the original, you're close!", "Guess the line, hear the real one, and the speaker judges: nailed, close or missed."],
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
export const popularGames = () => GAMES.filter((g) => g.tag === "popular");
export const newGames = () => GAMES.filter((g) => g.tag === "new");
export const addedGames = () => GAMES.filter((g) => g.tag === "added");
