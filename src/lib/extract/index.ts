import type { SourceDocument, SourceFormat } from '@/types';
import { extractDocxText } from './docx';
import { openPdf, type ThumbnailHandler } from './pdf';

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

export interface ReadOptions {
  onProgress?: ProgressHandler;
  /**
   * PDF 일 때만 부른다. 쪽 그림은 본문보다 늦게, 그려지는 대로 한 장씩 온다.
   * 곧 `readDocument` 가 끝난 뒤에도 계속 호출된다.
   */
  onThumbnail?: ThumbnailHandler;
  /** 다른 파일로 갈아탈 때 끊는다. 안 끊으면 남은 쪽을 계속 그린다. */
  signal?: AbortSignal;
}

/** 무거운 파서는 여기서 처음 동적 import 된다. 첫 화면 번들에는 들어가지 않는다. */
export const readDocument = async (
  file: File,
  { onProgress, onThumbnail, signal }: ReadOptions = {},
): Promise<SourceDocument> => {
  const format = detectFormat(file.name);

  /* Word 는 쪽 개념이 없어서 통째로 한 쪽처럼 다룬다. 쪽 그림도 없다. */
  if (format === 'docx') {
    const text = await extractDocxText(file);
    return { name: file.name, format, pages: [text], ...diagnose(text) };
  }

  const pdf = await openPdf(file, onProgress);

  /*
   * 쪽 그림은 기다리지 않고 넘어간다. 여기서 붙들면 수십 쪽짜리에서 단어 목록이
   * 한참 늦게 뜨는데, 정작 그림은 쪽 고르기 화면에 가기 전까지 쓸 데가 없다.
   * 문서는 열어 둔 채 넘기고, 다 그리거나 끊긴 뒤에 닫는다.
   */
  if (onThumbnail && !signal?.aborted) {
    void pdf
      .renderThumbnails(onThumbnail, signal)
      .catch(() => {
        // 그림이 없어도 쪽 번호와 단어 수로 고를 수 있다. 조용히 넘어간다.
      })
      .finally(() => void pdf.close());
  } else {
    await pdf.close();
  }

  return {
    name: file.name,
    format,
    pages: pdf.pages,
    ...diagnose(pdf.pages.join('\n')),
  };
};
