import { FileUp, FileCheck2 } from 'lucide-react';
import './DocumentTools.css';

export function DocumentHeading({ title, children }) {
  return <header className="docs-heading">
    <h1 className="shell__title">{title}</h1>
    <p>{children}</p>
  </header>;
}

export function ResumeUpload({ file, onSelect, disabled, label = 'Choose a resume' }) {
  const Icon = file ? FileCheck2 : FileUp;
  return (
    <label className="docs-upload" data-ready={Boolean(file)}>
      <input type="file" aria-label={label} accept=".pdf,.doc,.docx" disabled={disabled}
        onChange={event => {
          const selected = event.target.files?.[0];
          if (selected) onSelect(selected);
          event.target.value = '';
        }} />
      <Icon size={25} aria-hidden="true" />
      <strong>{file ? file.name : 'Drop your resume here or choose a file'}</strong>
      <span>{file ? `${Math.ceil(file.size / 1024)} KB · Choose another file` : 'PDF, DOC or DOCX · Up to 10 MB'}</span>
    </label>
  );
}
