/**
 * The script: one idea per step, in the order they build on each other. Every
 * step has something to do, and a sentence that says what it showed. Claims
 * about the model are checked in journey.test.ts.
 */
import type { ComponentType, ReactNode } from 'react'
import { formatNum, formatPct } from '../components/display'
import { topGuesses } from '../components/guesses'
import { dotProduct } from '../engine'
import { ATE, LAST_THE, type Run } from './run'
import type { SceneProps } from './scene'
import { AgainScene, CloudScene, WriteScene } from './scenes/answer'
import { PuzzleScene, UnlockScene } from './scenes/finale'
import { GraphScene, HeadsScene, LookBackScene } from './scenes/looking'
import { AddScene, BlendScene, CardsScene, GridScene, MaskScene, MatchScene, PercentScene } from './scenes/math'
import { InsideScene, LikesScene, WakeScene } from './scenes/neurons'
import { FinishScene } from './scenes/start'
import { NumbersScene, OrderScene, SimilarScene } from './scenes/words'

export interface Step {
  /** Its place in the URL: /journey/<id>. */
  id: string
  /** Index into CHAPTERS. */
  chapter: number
  title: string
  text: ReactNode
  /** What to do. */
  task: string
  /** What it showed, once it's done. */
  takeaway(run: Run): ReactNode
  Scene: ComponentType<SceneProps>
}

export interface Chapter {
  name: string
  /** The hue of the light behind its scenes. The light fades straight from one number to the next, hence the negative ones. */
  hue: number
}

export const CHAPTERS: readonly Chapter[] = [
  { name: 'The guess', hue: 60 },
  { name: 'Words', hue: -60 },
  { name: 'Looking back', hue: -160 },
  { name: 'The math of attention', hue: -110 },
  { name: 'Neurons', hue: 35 },
  { name: 'The answer', hue: 150 },
  { name: 'The finish', hue: 85 },
]

export const STEPS: readonly Step[] = [
  {
    id: 'finish-the-sentence',
    chapter: 0,
    title: 'Finish the sentence',
    text: 'You do this all the time without thinking. What comes next?',
    task: 'Pick a word.',
    takeaway: () => 'Guessing the next word is all it does.',
    Scene: FinishScene,
  },
  {
    id: 'words-become-numbers',
    chapter: 1,
    title: 'First, words become numbers',
    text: 'A computer can’t read. So the model swaps every word for its own list of 16 numbers.',
    task: 'Tap each word to turn it into numbers.',
    takeaway: () => 'Red is above zero and blue is below. Both “the” rows match: same word, same numbers.',
    Scene: NumbersScene,
  },
  {
    id: 'similar-words',
    chapter: 1,
    title: 'Similar words get similar numbers',
    text: 'The model learned these numbers from thousands of sentences. Nobody told it what any word means.',
    task: 'Find the word whose numbers look most like “sat”.',
    takeaway: () => '“stood” comes closest by far. It fits in the same places as “sat”, so their numbers ended up alike.',
    Scene: SimilarScene,
  },
  {
    id: 'word-order',
    chapter: 1,
    title: 'The place counts too',
    text: '“The dog chased the cat” is not “the cat chased the dog”. So the model adds a second list that says where each word stands.',
    task: 'Tap the other “the” and watch what changes.',
    takeaway: () => 'The word’s own numbers stay the same, but its place changes the result. Now the two can be told apart. This is called a positional embedding.',
    Scene: OrderScene,
  },
  {
    id: 'looking-back',
    chapter: 2,
    title: 'Now the words look back',
    text: 'What follows the last “the”? By itself, “the” gives nothing away. It needs clues from the words before it.',
    task: 'Tap the two words that would help you most.',
    takeaway: () => 'This looking back is called attention.',
    Scene: LookBackScene,
  },
  {
    id: 'attention-graph',
    chapter: 2,
    title: 'Every word does this',
    text: 'Each word sends arrows to the words it looks at. The thicker the arrow, the harder it looks. “start” just marks where the text begins.',
    task: 'Tap three words to draw their arrows.',
    takeaway: () => 'You have drawn the attention graph. Arrows point back, or at the word itself, but never ahead.',
    Scene: GraphScene,
  },
  {
    id: 'two-heads',
    chapter: 2,
    title: 'Two ways of looking',
    text: 'The model looks twice at the same time, with two “heads”. Each has learned to look for something else. Here is a new sentence.',
    task: 'Switch to head 2.',
    takeaway: () => 'Two heads, two questions at once.',
    Scene: HeadsScene,
  },
  {
    id: 'three-cards',
    chapter: 3,
    title: 'How does a word know where to look?',
    text: 'Every word fills in three cards. Each card is a short list of 8 numbers.',
    task: 'Make all three cards.',
    takeaway: () => 'Think of a library. The query is what you search for, the key is the label on a book, and the value is what’s inside.',
    Scene: CardsScene,
  },
  {
    id: 'query-meets-key',
    chapter: 3,
    title: 'Does the key fit the query?',
    text: 'To see how well two cards match, multiply them pair by pair and add everything up. A higher total is a better match.',
    task: 'Score the key of “ate”, then try another word.',
    takeaway: (run) => (
      <>
        “ate” scores {formatNum(dotProduct(run.story, 'block.0.attn.head.0.scores', LAST_THE, ATE).sum)}. That is below zero, but no other word scores higher, so
        “ate” is the best match.
      </>
    ),
    Scene: MatchScene,
  },
  {
    id: 'all-at-once',
    chapter: 3,
    title: 'Now all of them at once',
    text: 'Every query is matched with every key, exactly the way you just did it.',
    task: 'Fill in the whole table.',
    takeaway: () => 'This is a matrix multiplication. It sounds hard, but it is only that same sum, 25 times. Tap any score to see its row and column.',
    Scene: GridScene,
  },
  {
    id: 'no-peeking',
    chapter: 3,
    title: 'No peeking ahead',
    text: 'While the model writes, later words don’t exist yet. But look at “ate”: its best match is the “the” that comes after it.',
    task: 'Cover the later words.',
    takeaway: () => 'Now a word can only look at itself and at what came before. That’s why the arrows never point ahead.',
    Scene: MaskScene,
  },
  {
    id: 'percentages',
    chapter: 3,
    title: 'Scores become percentages',
    text: 'Back to the last “the”. Raw scores are hard to use, so the model turns them into shares that add up to 100%.',
    task: 'Turn the scores into percentages.',
    takeaway: () => 'There they are: the numbers on the arrows. This step is called softmax.',
    Scene: PercentScene,
  },
  {
    id: 'the-mix',
    chapter: 3,
    title: 'Collect what was found',
    text: 'Now every word hands over its value card. The more attention it got, the more its card counts.',
    task: 'Mix the values.',
    takeaway: () => 'The last “the” now holds a mix that is almost all “ate” and “mouse”.',
    Scene: BlendScene,
  },
  {
    id: 'add-it-up',
    chapter: 3,
    title: 'And add it to the word',
    text: 'What both heads found is combined and added to the word’s own numbers. Watch what that does to the guess.',
    task: 'Add it.',
    takeaway: () => 'One look back changes the guess.',
    Scene: AddScene,
  },
  {
    id: 'neurons-fire',
    chapter: 4,
    title: 'Next, each word thinks alone',
    text: 'The new numbers go through 64 neurons. Each one is a tiny detector that fires when it spots its pattern.',
    task: 'Tap the other words and watch which neurons fire.',
    takeaway: () => 'Every word goes through the same 64 neurons, but different ones fire.',
    Scene: WakeScene,
  },
  {
    id: 'what-neurons-like',
    chapter: 4,
    title: 'What makes a neuron fire?',
    text: 'These are the neurons at work on “ate”. To test one, we swap in every word the model knows and see which make it fire.',
    task: 'Tap a dark neuron.',
    takeaway: () => 'Neurons learn what to react to.',
    Scene: LikesScene,
  },
  {
    id: 'inside-a-neuron',
    chapter: 4,
    title: 'Inside one neuron',
    text: 'A neuron weighs each of the word’s 16 numbers, adds them up, and then fires or stays quiet.',
    task: 'Send the numbers into both neurons.',
    takeaway: () => 'Above zero it fires, below zero it stays quiet. All 64 do this at the same time.',
    Scene: InsideScene,
  },
  {
    id: 'round-two',
    chapter: 5,
    title: 'Then it all happens again',
    text: 'A second round of attention and neurons, built just like the first. At every stop we can ask for the model’s best guess.',
    task: 'Walk to the last stop.',
    takeaway: (run) => {
      const [top] = topGuesses(run.story, 1)
      return `The guess wobbles, then settles: “${top.word}”, ${formatPct(top.p)}. Big models go through dozens of rounds like this.`
    },
    Scene: AgainScene,
  },
  {
    id: 'every-word-scored',
    chapter: 5,
    title: 'A score for every word',
    text: 'At the end, the last word’s numbers are matched with every word the model knows, the way queries met keys.',
    task: 'Match them all.',
    takeaway: () => 'The scores become percentages again, and the bigger the word, the likelier it is. Tap a few to compare.',
    Scene: CloudScene,
  },
  {
    id: 'one-word-at-a-time',
    chapter: 5,
    title: 'One word at a time',
    text: 'Pick a word, add it, and start again from the top. That is how this model writes, and ChatGPT too.',
    task: 'Let it write a few words.',
    takeaway: () => 'Guess, add, repeat. The rest is what you saw on the way here.',
    Scene: WriteScene,
  },
  {
    id: 'last-puzzle',
    chapter: 6,
    title: 'One last puzzle',
    text: 'You now know all four parts. Switch off one at a time: the model still says “cheese”, except once. Which part can’t it do without?',
    task: 'Find the part that changes the answer.',
    takeaway: () => 'Block 1 attention! Without that first look back, the model guesses animals and people instead of food.',
    Scene: PuzzleScene,
  },
  {
    id: 'unlocked',
    chapter: 6,
    title: 'You’ve seen how it works',
    text: 'Everything is open now. Explore the whole model with your own sentences, as deep as you like.',
    task: '',
    takeaway: () => 'Come back to any step whenever you like.',
    Scene: UnlockScene,
  },
]

export const stepPath = (index: number) => `/journey/${STEPS[index].id}`

/** The step a path asks for: its index, −1 for the journey in general, or null when the path isn't part of it. */
export function stepOf(pathname: string): number | null {
  const m = /^\/journey(?:\/([\w-]*))?\/?$/.exec(pathname)
  return m ? STEPS.findIndex((s) => s.id === m[1]) : null
}
