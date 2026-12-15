import { Mark } from '@/components/mark';
import { palettes } from '@/components/recap-art';
import { identityPreviews } from '@/lib/demo';
import { identityCriteriaLabel, identityRarityLabel, recapIdentity } from '@/lib/personal-recap';

export default function IdentityPreviewPage() {
  return <main className="identity-preview-page" lang="ko">
    <a href="/"><Mark /></a>
    <h1>Identity 미리보기</h1>
    <p>샘플 데이터로 각 유형의 화면과 포스터를 확인할 수 있습니다.</p>
    <ul>
      {Object.entries(identityPreviews).map(([key, recap]) => {
        const identity = recapIdentity(recap);
        const rarity = identityRarityLabel(identity.id);
        const [background, color] = palettes[identity.id];
        return <li key={key}><a href={`/?identity=${key}`} style={{background,color}}>
          <span>{identity.ko}{rarity && <span className="identity-rarity">{rarity}</span>}<small className="identity-preview-criteria">{identityCriteriaLabel(identity.id)}</small></span><span aria-hidden="true">↗</span>
        </a></li>;
      })}
    </ul>
  </main>;
}
