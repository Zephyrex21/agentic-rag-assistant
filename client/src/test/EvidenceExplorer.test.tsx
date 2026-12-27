import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EvidenceExplorer } from '../components/documents/EvidenceExplorer';

const { getDocumentEvidence } = vi.hoisted(() => ({ getDocumentEvidence: vi.fn() }));
vi.mock('../lib/api', () => ({ getDocumentEvidence }));
afterEach(() => { cleanup(); getDocumentEvidence.mockReset(); });

it('loads evidence only on open, and pages on demand', async () => {
  getDocumentEvidence.mockImplementation(async (_id: string, offset: number) => ({
    chunks: [{ chunkIndex: offset, section: 'Pricing', text: offset === 0 ? 'First evidence' : 'More evidence' }],
    offset, limit: 10, total: 11, hasMore: offset === 0,
  }));
  render(<EvidenceExplorer doc={{ id: 'd1', filename: 'Guide.md', status: 'ready', chunkCount: 11, uploadedAt: 'today', folderId: null }} />);
  expect(getDocumentEvidence).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /preview indexed passages/i }));
  expect(await screen.findByText('First evidence')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(await screen.findByText('More evidence')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
});
