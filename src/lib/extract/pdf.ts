import type { PDFDocumentProxy } from 'pdfjs-dist';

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

/* ── 쪽 그림 ───────────────────────────────────────────────── */

export interface PageThumbnail {
  /** object URL. 다 쓰고 나면 `URL.revokeObjectURL` 로 돌려줘야 메모리가 풀린다. */
  url: string;
  /** 가로÷세로. 쪽마다 다를 수 있어(가로 쪽, 표지) 그림과 함께 넘긴다. */
  aspectRatio: number;
}

export type ThumbnailHandler = (
  pageNumber: number,
  thumbnail: PageThumbnail,
) => void;

/** 미리보기 카드가 가질 수 있는 최대 CSS 폭(px). style.css.ts 의 pageGrid 와 맞춰 둔다. */
const THUMBNAIL_CSS_WIDTH = 200;

/**
 * 실제로 그릴 픽셀 폭.
 *
 * CSS 폭 그대로 그리면 레티나(2배) 화면에서 그림이 늘어나 글자가 뭉갠다.
 * 3배부터는 눈에 띄는 차이 없이 용량만 늘어서 2배에서 끊는다.
 */
const thumbnailWidth = (): number =>
  THUMBNAIL_CSS_WIDTH * Math.min(window.devicePixelRatio || 1, 2);

/**
 * 캔버스를 JPEG 로 굽는다.
 *
 * `toDataURL` 은 base64 라 같은 그림이 1.33배로 부풀고, 그 문자열이 통째로
 * 자바스크립트 힙에 남는다. Blob 은 힙 밖에 있고 인코딩도 메인 스레드를 덜 막는다.
 */
const toBlobUrl = (canvas: HTMLCanvasElement): Promise<string> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(URL.createObjectURL(blob))
          : reject(new Error('쪽 그림을 만들지 못했습니다.')),
      'image/jpeg',
      0.75,
    );
  });

/**
 * 쪽마다 축소 그림을 그려 한 장씩 넘긴다.
 *
 * 전부 그릴 때까지 기다리면 수십 쪽짜리에서 화면이 오래 비어 고를 수가 없다.
 * 캔버스는 하나만 만들어 돌려 쓴다. 쪽 수만큼 만들면 사파리의 캔버스 메모리 상한에 걸린다.
 */
const renderThumbnails = async (
  document: PDFDocumentProxy,
  onPage: ThumbnailHandler,
  signal?: AbortSignal,
): Promise<void> => {
  const canvas = window.document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) throw new Error('캔버스를 만들지 못했습니다.');

  const width = thumbnailWidth();

  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      if (signal?.aborted) return;

      const page = await document.getPage(pageNumber);
      const scale = width / page.getViewport({ scale: 1 }).width;
      const viewport = page.getViewport({ scale });

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      // 배경이 투명하면 JPEG 로 구울 때 검게 깔린다. 종이처럼 흰색을 먼저 칠한다.
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, canvas.width, canvas.height);

      /*
       * intent 를 print 로 두는 이유는 화면 렌더가 requestAnimationFrame 스케줄러를
       * 타기 때문이다. 탭이 백그라운드면 rAF 가 멈춰 썸네일이 영영 안 그려진다.
       * print 경로는 rAF 없이 한 번에 그린다.
       */
      const task = page.render({
        canvas,
        canvasContext: context,
        viewport,
        intent: 'print',
      });

      /* 중단 신호가 와도 이미 시작한 렌더는 스스로 멈추지 않는다. 직접 끊어야 CPU 를 놓는다. */
      const cancel = () => task.cancel();
      signal?.addEventListener('abort', cancel, { once: true });

      try {
        await task.promise;
      } catch (caught) {
        if (signal?.aborted) return;
        throw caught;
      } finally {
        signal?.removeEventListener('abort', cancel);
        page.cleanup();
      }

      const url = await toBlobUrl(canvas);

      /* 굽는 사이에 파일이 바뀌었을 수 있다. 늦게 도착한 그림은 새 문서의 쪽을 덮어쓴다. */
      if (signal?.aborted) {
        URL.revokeObjectURL(url);
        return;
      }

      onPage(pageNumber, {
        url,
        aspectRatio: viewport.width / viewport.height,
      });
    }
  } finally {
    /* 사파리는 캔버스 픽셀 버퍼를 늦게 놓는다. 0 으로 줄여 바로 반납시킨다. */
    canvas.width = 0;
    canvas.height = 0;
  }
};

/* ── 문서 열기 ─────────────────────────────────────────────── */

/**
 * 본문을 다 읽은 뒤에도 열어 둔 문서.
 *
 * 쪽 그림을 같은 문서에서 마저 그리기 위해서다. 그림 때문에 파일을 다시 열면
 * 파일을 통째로 한 번 더 읽고 파싱까지 되풀이한다.
 */
export interface OpenPdf {
  /** 쪽별 원문. 쪽을 골라 단어를 뽑으려면 합치기 전 상태가 필요하다. */
  pages: string[];
  renderThumbnails: (
    onPage: ThumbnailHandler,
    signal?: AbortSignal,
  ) => Promise<void>;
  close: () => Promise<void>;
}

/**
 * 문서를 열고 쪽별 원문까지 읽어 둔다.
 *
 * 한글·중국어·일본어 PDF 는 글자를 CID 로 넣고 CMap 으로 유니코드에 대응시킨다.
 * cMapUrl 을 주지 않으면 pdf.js 가 그 글자들을 통째로 버리고 문장부호만 남긴다.
 * 실제로 `1 □□□ chore (집안)일, 잡일` 이 `1 □□□ chore ( ) ,` 로 나온다.
 *
 * 다 쓰면 반드시 `close()` 를 불러야 워커가 붙들고 있던 문서가 풀린다.
 */
export const openPdf = async (
  file: File,
  onProgress?: ProgressHandler,
): Promise<OpenPdf> => {
  const [pdfjs, port] = await Promise.all([
    import('pdfjs-dist'),
    getWorkerPort(),
  ]);

  pdfjs.GlobalWorkerOptions.workerPort = port;

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: `${import.meta.env.BASE_URL}cmaps/`,
    cMapPacked: true,
  });

  let document: PDFDocumentProxy;

  try {
    document = await loadingTask.promise;
  } catch (caught) {
    await loadingTask.destroy();
    throw caught;
  }

  const pages: string[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();

      pages.push(joinItems(content.items));
      page.cleanup();
      onProgress?.(pageNumber, document.numPages);
    }
  } catch (caught) {
    await loadingTask.destroy();
    throw caught;
  }

  return {
    pages,
    renderThumbnails: (onPage, signal) =>
      renderThumbnails(document, onPage, signal),
    close: () => loadingTask.destroy(),
  };
};
