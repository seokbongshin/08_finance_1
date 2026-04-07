재무 데이터 시각화 + AI 쉬운 해설 서비스입니다.

- **검색**: `corp.xml` 기반 회사명 → `corp_code` 검색
- **시각화**: OpenDART “단일회사 주요계정” 실제 데이터를 차트로 표시
- **AI 해설**: Gemini로 누구나 이해하기 쉬운 요약/해설 생성

## 필수 설정

`.env.local`을 만들고 아래 값을 입력하세요.

```bash
OPENDART_API_KEY=...
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.0-flash
DART_SINGLE_CORP_MAJOR_ACCOUNTS_GUIDE=...
```

`.env.example`는 템플릿이며, 실키는 커밋하지 않습니다.

## Getting Started

First, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### corp 인덱스 생성

이 프로젝트는 빌드 전에 `corp.xml`을 인덱싱해서 `public/data/corp-index.json`을 생성합니다.

```bash
npm run build:corp-index
```

기본 입력 파일 경로는 `c:\\Users\\KE033\\Downloads\\corp.xml`입니다.
다른 경로를 쓰려면 환경변수 `CORP_XML_PATH`로 지정하세요.

```bash
set CORP_XML_PATH=d:\path\to\corp.xml
npm run build:corp-index
```

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
