import type {Metadata} from 'next';

function page(title: string, description: string, shareDescription = description) {
  return {title, description, openGraph: {title, description: shareDescription}} satisfies Metadata;
}

export const pageMetadata = {
  ko: page('re:git — 올해의 코드를 다시 읽다', 'GitHub에 남긴 한 해의 기록을 장면으로 엮는 연말결산.', 'GitHub에 남긴 한 해의 기록을 다시 읽다.'),
  en: page('re:git — Your year in code', 'A visual story of your year on GitHub.'),
};
