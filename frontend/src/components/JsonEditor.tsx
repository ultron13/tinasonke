import { ChangeEvent } from 'react';

interface JsonEditorProps {
  id: string;
  label: string;
  value: string;
  error?: string | null;
  rows?: number;
  onChange: (value: string) => void;
}

export function JsonEditor({ id, label, value, error, rows = 16, onChange }: JsonEditorProps) {
  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange(event.target.value);
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        className={error ? 'textarea textarea-error' : 'textarea'}
        value={value}
        rows={rows}
        spellCheck={false}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={handleChange}
      />
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
