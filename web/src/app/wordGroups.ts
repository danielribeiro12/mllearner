/** The model's vocabulary sorted by the job each word does, for the word picker. A test checks it covers every word. */
export const WORD_GROUPS: { label: string; words: string[] }[] = [
  { label: 'Animals and people', words: ['cat', 'dog', 'bird', 'fox', 'mouse', 'frog', 'girl', 'boy', 'man', 'woman'] },
  { label: 'Actions', words: ['ate', 'chased', 'saw', 'liked', 'found', 'followed', 'heard', 'sat', 'slept', 'ran', 'jumped', 'stood', 'waited'] },
  { label: 'Food', words: ['cheese', 'fish', 'bread', 'cake', 'pie'] },
  { label: 'Places', words: ['mat', 'rug', 'bed', 'box', 'tree', 'hill', 'chair', 'table', 'floor'] },
  { label: 'Describing words', words: ['big', 'small', 'young', 'happy', 'lazy', 'brown', 'sleepy', 'red', 'new'] },
  { label: 'Little words', words: ['the', 'a', 'on', 'under', 'in', 'near', 'by', '.'] },
]
