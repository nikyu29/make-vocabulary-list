export { createRandom, createSeed, shuffle } from './shuffle';
export {
  lemmaCandidates,
  normalizeText,
  resolveLemmas,
  tokenize,
} from './tokenize';
export {
  buildEntries,
  orderEntries,
  paginate,
  resolveFaces,
  type PrintedEntry,
} from './wordbook';
export { extractPairs, hasEnoughPairs, type WordPair } from './pairs';
export {
  cleanDefinition,
  lookupMeanings,
  type LookupStatus,
} from './dictionary';
export { readMeaningCache, writeMeaningCache } from './meaningCache';
export {
  detectFormat,
  readDocument,
  UnsupportedFileError,
  type ReadOptions,
} from './extract';
export type { PageThumbnail } from './extract/pdf';
export {
  allPages,
  formatPageRanges,
  parsePageRange,
  textOfPages,
} from './pages';
