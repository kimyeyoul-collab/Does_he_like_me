/**
 * 카카오페이 결제 연결 자리.
 *
 * 지금 배포본(GitHub Pages 정적 빌드)에는 결제 서버가 없어서 실제 결제는 일어나지 않는다.
 * 서버(Vercel 등)에 결제 API를 올리고 카카오페이(또는 포트원) 가맹점 키를 넣으면
 * 이 파일의 두 함수 몸통만 실제 요청으로 바꾸면 화면 코드는 그대로 쓸 수 있다.
 *
 *  1) 결제 준비  POST /api/kakao/ready   → 카카오페이 결제창 주소(redirect_url) 받기
 *  2) 결제 승인  POST /api/kakao/approve → pg_token·tid로 승인, 금액 검증 후 잠금 해제
 *
 * 승인 결과는 반드시 서버에서 검증한 값을 쓴다. 클라이언트에서 "결제됐다"고 표시하지 않는다.
 */

export const PAYMENT = {
  productName: 'LOVE SIGNAL PREMIUM',
  methodLabel: '카카오페이',
  /** 1회 결제 가격 (원) */
  amount: 4_900,
  amountLabel: '4,900원',
  /** 버튼·안내에 쓰는 한 줄 표기 */
  summaryLabel: '카카오페이 · 4,900원 · 1회 결제',
  /** 결제 API가 붙기 전에는 false — 화면에서 "연결 전" 안내를 보여 준다. */
  connected: false,
} as const;

export interface KakaoPayCheckoutRequest {
  /** 주문 번호 — 서버에서 중복 결제를 막는 데 쓴다. */
  orderId: string;
  amount: number;
  productName: string;
  /** 결제창을 마친 뒤 돌아올 주소 */
  returnUrl?: string;
  cancelUrl?: string;
}

export interface KakaoPayCheckout {
  /** 카카오페이 결제 고유번호 */
  tid: string;
  /** 사용자를 보낼 카카오페이 결제창 주소 */
  redirectUrl: string;
}

export interface KakaoPayVerification {
  approved: boolean;
  tid: string;
  amount: number;
  approvedAt: string;
}

/** 결제 서버·가맹점 키가 아직 연결되지 않았을 때 던지는 오류. */
export class PaymentNotConnectedError extends Error {
  readonly code = 'PAYMENT_NOT_CONNECTED';

  constructor(message = '카카오페이 결제는 아직 연결 전이에요.') {
    super(message);
    this.name = 'PaymentNotConnectedError';
  }
}

/** 서버가 없어도 되는 주문 번호 생성기. */
export function createOrderId(now = Date.now()): string {
  return `dhlm-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isPaymentConnected(): boolean {
  return PAYMENT.connected;
}

/**
 * 카카오페이 결제 준비 요청.
 * 지금은 항상 PaymentNotConnectedError — 가짜 승인을 돌려주지 않는다.
 */
export async function requestKakaoPayCheckout(
  request: KakaoPayCheckoutRequest,
): Promise<KakaoPayCheckout> {
  void request;
  throw new PaymentNotConnectedError();
}

/**
 * 카카오페이 결제 승인 결과 확인.
 * 서버가 pg_token으로 승인을 마친 뒤에만 approved: true를 돌려주도록 구현한다.
 */
export async function verifyKakaoPayPayment(params: {
  tid: string;
  pgToken: string;
  expectedAmount: number;
}): Promise<KakaoPayVerification> {
  void params;
  throw new PaymentNotConnectedError();
}
