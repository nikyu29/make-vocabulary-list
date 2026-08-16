import type { SourceDocument, SourceFormat } from '@/types';
import { extractDocxText } from './docx';
import { extractPdfText } from './pdf';

export class UnsupportedFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedFileError';
  }
}

export const detectFormat = (fileName: string): SourceFormat => {
  const extension = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();

  if (extension === '.pdf') return 'pdf';
  if (extension === '.docx') return 'docx';

  if (extension === '.doc') {
    throw new UnsupportedFileError(
      '구형 .doc 형식은 읽을 수 없습니다. Word에서 .docx로 저장한 뒤 올려주세요.',
    );
  }

  throw new UnsupportedFileError(
    'PDF 또는 Word(.docx) 파일만 올릴 수 있습니다.',
  );
};

type ProgressHandler = (loaded: number, total: number) => void;

const SAMPLE_LENGTH = 400;

/**
 * 뜻을 못 뽑았을 때 원인을 가르기 위한 진단값.
 * 한글이 0자면 파서 문제가 아니라 문서에서 글자 자체가 읽히지 않은 것이다
 * (뜻이 이미지이거나 폰트에 유니코드 정보가 없는 PDF).
 */
const diagnose = (text: string) => {
  const hangul = text.match(/[가-힣]/g);
  const first = text.search(/[가-힣]/);
  const from = first < 0 ? 0 : Math.max(0, first - SAMPLE_LENGTH / 4);

  return {
    hangulCount: hangul?.length ?? 0,
    sample: text.slice(from, from + SAMPLE_LENGTH),
  };
};

/** 무거운 파서는 여기서 처음 동적 import 된다. 첫 화면 번들에는 들어가지 않는다. */
export const readDocument = async (
  file: File,
  onProgress?: ProgressHandler,
): Promise<SourceDocument> => {
  const format = detectFormat(file.name);

  if (format === 'pdf') {
    const { text, pageCount } = await extractPdfText(file, onProgress);
    return { name: file.name, format, text, pageCount, ...diagnose(text) };
  }

  const text = await extractDocxText(file);
  return { name: file.name, format, text, ...diagnose(text) };
};
