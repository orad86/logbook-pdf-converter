'use client';

import { renderMarkdown } from '@/lib/render-markdown';
import Modal from './Modal';

interface Props {
  title: string;
  body: string;
  onClose: () => void;
}

export default function LegalModal({ title, body, onClose }: Props) {
  return (
    <Modal
      title={title}
      titleId="legal-title"
      onClose={onClose}
      // Terms and Privacy are prose — the scroll container needs to be
      // reachable by keyboard in its own right.
      bodyLabel={title}
      className="max-w-2xl"
    >
      <div className="px-5 py-3">{renderMarkdown(body)}</div>
    </Modal>
  );
}
