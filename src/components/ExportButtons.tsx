import type { FeatureGroup } from '../types';
import { downloadExport } from '../services/api';

interface ExportButtonsProps {
  results: FeatureGroup[];
  disabled?: boolean;
  onError: (message: string) => void;
}

export function ExportButtons({ results, disabled = false, onError }: ExportButtonsProps) {
  async function handleExport(format: 'csv' | 'markdown') {
    try {
      await downloadExport(format, results);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Export failed.');
    }
  }

  return (
    <div className="export-actions">
      <button type="button" disabled={disabled} onClick={() => handleExport('csv')}>
        Export CSV
      </button>
      <button type="button" disabled={disabled} onClick={() => handleExport('markdown')}>
        Export Markdown
      </button>
    </div>
  );
}
