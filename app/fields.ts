export const languages = [
  ['bn-IN', 'Bengali'],
  ['en-IN', 'English (India)'],
  ['gu-IN', 'Gujarati'],
  ['hi-IN', 'Hindi'],
  ['kn-IN', 'Kannada'],
  ['ml-IN', 'Malayalam'],
  ['mr-IN', 'Marathi'],
  ['pa-IN', 'Punjabi'],
  ['ta-IN', 'Tamil'],
  ['te-IN', 'Telugu'],
].map(([value, label]) => ({ value, label }));

export function options(values: (string | number)[]) {
  return values.map((value) => ({ value, label: String(value) }));
}
