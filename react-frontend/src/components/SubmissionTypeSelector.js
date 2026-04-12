import React from 'react';
import './SubmissionTypeSelector.css';

const TYPE_OPTIONS = [
  { value: 'short', label: 'Short Video' },
  { value: 'full', label: 'Full Video' },
//   { value: 'audio', label: 'Audio-based' }
];

const SubmissionTypeSelector = ({ value, onChange, error, disabled }) => {
  return (
    <div className="submission-type-selector">
      <label htmlFor="submissionType">Submission Type *</label>
      <select
        id="submissionType"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={error ? 'field-error' : ''}
      >
        <option value="">Select submission type</option>
        {TYPE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <small className="field-error-text">{error}</small>}
    </div>
  );
};

export default SubmissionTypeSelector;
