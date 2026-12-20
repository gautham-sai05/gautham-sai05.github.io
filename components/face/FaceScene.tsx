'use client';

import dynamic from 'next/dynamic';
import s from './Face.module.css';

const FaceCanvas = dynamic(() => import('./FaceCanvas'), {
  ssr: false,
  loading: () => <div className={s.board} aria-hidden="true" />,
});

export function FaceScene() {
  return <FaceCanvas />;
}
