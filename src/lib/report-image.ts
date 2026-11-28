import { toPng } from 'html-to-image';

/** iOS 사파리 캔버스 한도(약 16.7M 픽셀) 아래로 맞춘다. */
const MAX_AREA_PX = 16_000_000;
const MAX_PIXEL_RATIO = 2;

export interface ReportImage {
  blob: Blob;
  fileName: string;
  width: number;
  height: number;
  pixelRatio: number;
}

/** 파일 이름에 쓸 수 없는 글자를 지운다. */
function safeName(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return cleaned || '호감도_리포트';
}

/**
 * 캡처에서 빼는 요소(`data-capture-ignore`)를 뺀 높이를 잰다.
 * 화면에 보이는 페이지는 건드리지 않고, 같은 폭의 복제본을 화면 밖에 붙여 높이만 읽는다.
 * (그냥 원래 높이로 찍으면 빠진 부분만큼 아래에 흰 여백이 생긴다.)
 */
function measureHeightWithoutIgnored(node: HTMLElement, width: number): number {
  const clone = node.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[data-capture-ignore="true"]').forEach((element) => element.remove());
  clone.style.width = `${width}px`;
  clone.style.margin = '0';

  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.style.cssText = `position:fixed;top:0;left:-20000px;width:${width}px;pointer-events:none;opacity:0;`;
  holder.appendChild(clone);
  document.body.appendChild(holder);
  const height = Math.ceil(clone.scrollHeight || clone.offsetHeight || 0);
  holder.remove();
  return height;
}

/**
 * 리포트 영역을 PNG 한 장으로 만든다.
 * - 화면에 그려진 모양 그대로 캡처하고, `data-capture-ignore="true"` 가 붙은 요소는 뺀다.
 * - 긴 페이지도 캔버스 한도를 넘지 않도록 배율을 자동으로 낮춘다.
 */
export async function captureReportImage(node: HTMLElement, nameHint: string): Promise<ReportImage> {
  if (typeof document === 'undefined') throw new Error('브라우저에서만 사진을 만들 수 있어요.');

  // 웹폰트가 아직 안 붙은 상태로 찍으면 글자가 흐려진다.
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* 폰트를 기다리지 못해도 캡처는 계속한다 */
    }
  }

  const width = Math.ceil(node.getBoundingClientRect().width || node.offsetWidth);
  const height =
    measureHeightWithoutIgnored(node, width) || Math.ceil(node.scrollHeight || node.offsetHeight);
  if (!width || !height) throw new Error('리포트 영역을 찾지 못했어요.');

  const areaRatio = Math.sqrt(MAX_AREA_PX / (width * height));
  const pixelRatio = Math.max(1, Math.min(MAX_PIXEL_RATIO, Number(areaRatio.toFixed(2))));

  const dataUrl = await toPng(node, {
    width,
    height,
    pixelRatio,
    backgroundColor: '#ffffff',
    // 복제본이 화면 가운데 정렬을 따라가면 이미지 안에서 오른쪽으로 밀려 잘리므로 여백을 없앤다.
    style: { margin: '0' },
    // 웹폰트는 CDN에서 받아 오는데, 캡처할 때 그 CSS를 읽으려 하면 브라우저 보안 규칙(CORS)에 걸려
    // 콘솔에 오류가 쌓인다. 화면에 이미 그려진 글자는 기기 기본 한글 폰트로 그대로 찍히므로 폰트 내장은 건너뛴다.
    skipFonts: true,
    filter: (element) =>
      !(element instanceof HTMLElement && element.dataset.captureIgnore === 'true'),
  });

  const blob = await (await fetch(dataUrl)).blob();
  return {
    blob,
    fileName: `호감도_리포트_${safeName(nameHint)}.png`,
    width: Math.round(width * pixelRatio),
    height: Math.round(height * pixelRatio),
    pixelRatio,
  };
}

/** <a download> 로 PNG를 내려받는다. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
