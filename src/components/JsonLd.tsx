export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // JSON-LD는 검색엔진용 구조화 데이터
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
