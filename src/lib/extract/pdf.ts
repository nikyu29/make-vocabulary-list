type ProgressHandler = (loaded: number, total: number) => void;

let workerPort: Worker | undefined;

/**
 * pdf.js는 자체 워커에서 파싱한다. 워커를 붙여 두면 수백 쪽짜리 PDF를 읽는
 * 동안에도 화면이 멈추지 않는다. 포트는 한 번만 만들어 재사용한다.
 */
const getWorkerPort = async (): Promise<Worker> => {
  if (!workerPort) {
    const { default: PdfWorker } =
      await import('pdfjs-dist/build/pdf.worker.mjs?worker');
    workerPort = new PdfWorker();
  }

  return workerPort;
};

interface TextItem {
  str: string;
  hasEOL: boolean;
  width: number;
  transform: number[];
}

/** 조각 사이가 이 정도(글자 크기 대비) 벌어져 있으면 진짜 띄어쓰기로 본다. */
const SPACE_RATIO = 0.2;

/**
 * pdf.js 가 준 텍스트 조각을 하나의 글로 잇는다.
 *
 * 조각마다 공백을 넣으면 `(집안)일` 이 `( 집안 ) 일` 이 되고, 합자 때문에 쪼개진
 * `fl`+`avor` 가 `fl avor` 가 된다. 둘 다 단어·뜻 파싱을 망가뜨린다.
 * 그래서 앞 조각이 끝난 x 좌표와 다음 조각이 시작하는 x 좌표를 비교해,
 * 실제로 벌어져 있을 때만 공백을 넣는다.
 */
const joinItems = (items: readonly unknown[]): string => {
  let text = '';
  let prevEnd: number | null = null;

  for (const raw of items) {
    const item = raw as Partial<TextItem>;
    if (typeof item.str !== 'string' || !item.transform) continue;

    const [scale, , , , x] = item.transform;
    const fontSize = Math.abs(scale) || 10;

    if (item.str !== '') {
      if (prevEnd !== null && x - prevEnd > fontSize * SPACE_RATIO) text += ' ';
      text += item.str;
      prevEnd = x + (item.width ?? 0);
    }

    // 줄바꿈을 살려야 줄 끝에서 하이픈으로 끊긴 단어를 되붙일 수 있다.
    if (item.hasEOL) {
      text += '\n';
      prevEnd = null;
    }
  }

  return text;
};

export const extractPdfText = async (
  file: File,
  onProgress?: ProgressHandler,
): Promise<{ text: string; pageCount: number }> => {
  const [pdfjs, port] = await Promise.all([
    import('pdfjs-dist'),
    getWorkerPort(),
  ]);

  pdfjs.GlobalWorkerOptions.workerPort = port;

  const data = new Uint8Array(await file.arrayBuffer());
  /*
   * 한글·중국어·일본어 PDF 는 글자를 CID 로 넣고 CMap 으로 유니코드에 대응시킨다.
   * cMapUrl 을 주지 않으면 pdf.js 가 그 글자들을 통째로 버리고 문장부호만 남긴다.
   * 실제로 `1 □□□ chore (집안)일, 잡일` 이 `1 □□□ chore ( ) ,` 로 나온다.
   */
  const loadingTask = pdfjs.getDocument({
    data,
    cMapUrl: `${import.meta.env.BASE_URL}cmaps/`,
    cMapPacked: true,
  });
  const document = await loadingTask.promise;
  const pages: string[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();

      pages.push(joinItems(content.items));
      page.cleanup();
      onProgress?.(pageNumber, document.numPages);
    }
  } finally {
    await loadingTask.destroy();
  }

  return { text: pages.join('\n'), pageCount: pages.length };
};
