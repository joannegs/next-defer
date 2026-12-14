'use client';

import { Defer } from 'next-defer';

export default function ImmediateChunkPage() {
  return (
    <main>
      <Defer
        load={() => import('../../../components/heavy/HeavyCard')}
        on="immediate"
        props={{ label: 'e2e' }}
        placeholder={<div>waiting for immediate…</div>}
        error={(retry) => (
          <div>
            <span>failed to load</span>
            <button onClick={retry}>retry</button>
          </div>
        )}
      />
    </main>
  );
}
