import { type FormEvent, useState } from 'react';

interface UploadFormProps {
  onSubmit?: (file: File, description: string) => void;
  isLoading?: boolean;
}

export function UploadForm({ onSubmit, isLoading = false }: UploadFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedFile) {
      return;
    }

    onSubmit?.(selectedFile, description);
  }

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Workflow recording</span>
        <input
          type="file"
          accept="video/mp4,.mp4"
          onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
        />
      </label>

      {selectedFile ? (
        <p className="selected-file">Selected: {selectedFile.name}</p>
      ) : (
        <p className="selected-file muted">No MP4 selected</p>
      )}

      <label className="field">
        <span>Workflow notes</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional context for the AI analysis"
          rows={5}
        />
      </label>

      <button type="submit" disabled={!selectedFile || isLoading}>
        {isLoading ? 'Uploading...' : 'Upload video'}
      </button>
    </form>
  );
}
