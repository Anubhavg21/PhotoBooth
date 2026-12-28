const PROMPTS = [
  'Catch the prettiest light in the room',
  'Take a photo of something that feels like today',
  'Make a tiny photo dump of your afternoon',
  'Find one pink or cream detail and keep it',
  'Take a soft portrait by the window',
  'Photograph a drink, a flower, or a little ritual',
  'Capture a laugh before it disappears',
  'Make a lock-screen photo you actually want to see',
];

export function todaysPrompt(): string {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const day = Math.floor((Date.now() - start.getTime()) / 86400000);
  return PROMPTS[day % PROMPTS.length];
}
