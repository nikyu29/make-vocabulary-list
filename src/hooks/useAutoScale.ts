import { useCallback, useEffect, useState } from 'react';

/**
 * A4 미리보기를 컨테이너 폭에 맞춰 줄인다.
 * 시트 자체는 mm 로 그려 두고 화면에서만 축소하기 때문에,
 * 미리보기에서 본 그대로가 종이에 나온다.
 */
const useAutoScale = (contentWidthPx: number) => {
  const [scale, setScale] = useState(1);

  /*
   * 첫 화면은 업로드 화면이라 잴 대상이 아직 없다. 파일을 올린 뒤에야 stage 가
   * 생기므로, 노드가 붙는 순간을 콜백 ref 로 받아 그때 관찰을 시작한다.
   * 보통 ref 로 잡으면 마운트 시점에 한 번 훑고 끝나 배율이 초깃값에 굳는다.
   */
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const ref = useCallback((element: HTMLDivElement | null) => {
    setNode(element);
  }, []);

  useEffect(() => {
    if (!node) return;

    const apply = (available: number) => {
      // 배치가 끝나기 전에는 0 이 들어온다. 그 값으로 배율을 굳히면 안 된다.
      if (available <= 0) return;

      setScale(Math.min(1, Math.max(0.2, available / contentWidthPx)));
    };

    /* 관찰자가 주는 contentRect 와 같은 기준(패딩 제외)으로 맞춘다. */
    const contentWidth = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(node);
      return (
        node.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
      );
    };

    apply(contentWidth());

    const observer = new ResizeObserver(([entry]) =>
      apply(entry.contentRect.width),
    );
    observer.observe(node);

    /* 탭이 배경으로 내려가면 ResizeObserver 전달이 멈춘다. 창 크기 변화는 이쪽으로도 받는다. */
    const handleResize = () => apply(contentWidth());
    window.addEventListener('resize', handleResize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [node, contentWidthPx]);

  return { ref, scale };
};

export default useAutoScale;
