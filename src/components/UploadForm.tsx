import { FileVideo, PlayCircle } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import type { Project } from '../types';

interface UploadFormProps {
  projects: Project[];
  selectedProjectId: string;
  featureName: string;
  onProjectChange: (projectId: string) => void;
  onFeatureNameChange: (featureName: string) => void;
  onSubmit: (file: File, description: string) => void;
  isLoading?: boolean;
}

export function UploadForm({
  projects,
  selectedProjectId,
  featureName,
  onProjectChange,
  onFeatureNameChange,
  onSubmit,
  isLoading = false,
}: UploadFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const previewUrl = useMemo(
    () => (selectedFile ? URL.createObjectURL(selectedFile) : ''),
    [selectedFile],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedFile) {
      return;
    }

    onSubmit(selectedFile, description);
  }

  return (
    <form className="upload-workbench" onSubmit={handleSubmit}>
      <section className="video-panel" aria-label="Recording preview">
        {previewUrl ? (
          <video className="video-preview" src={previewUrl} controls />
        ) : (
          <div className="video-empty">
            <FileVideo size={34} />
            <span>Select an MP4 recording to preview it here.</span>
          </div>
        )}
      </section>

      <section className="upload-controls" aria-label="Analyze recording controls">
        <div className="field-row">
          <label className="field">
            <span>Project</span>
            <select value={selectedProjectId} onChange={(event) => onProjectChange(event.target.value)}>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Feature</span>
            <input
              value={featureName}
              onChange={(event) => onFeatureNameChange(event.target.value)}
              placeholder="Checkout, onboarding, search..."
            />
          </label>
        </div>

        <label className="file-drop">
          <input
            type="file"
            accept="video/mp4,.mp4"
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
          />
          <FileVideo size={20} />
          <span>{selectedFile ? selectedFile.name : 'Choose MP4 recording'}</span>
        </label>

        <label className="field">
          <span>Workflow context</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add role, expected path, edge cases, or product context for the AI analysis."
            rows={6}
          />
        </label>

        <button className="primary-action" type="submit" disabled={!selectedFile || isLoading || !featureName.trim()}>
          <PlayCircle size={18} />
          {isLoading ? 'Analyzing...' : 'Analyze recording'}
        </button>
      </section>
    </form>
  );
}
