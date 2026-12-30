export function FormField({
  label,
  hint,
  error,
  className = '',
  id,
  as: element,
  ...inputProps
}) {
  const inputId = id || inputProps.name;
  return (
    <label className={`form-field ${className}`.trim()} htmlFor={inputId}>
      <span className="field-label">{label}</span>
      {element === 'textarea' ? (
        <textarea id={inputId} {...inputProps} />
      ) : (
        <input id={inputId} {...inputProps} />
      )}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export function SelectField({ label, options, className = '', ...props }) {
  return (
    <label className={`form-field ${className}`.trim()} htmlFor={props.name}>
      <span className="field-label">{label}</span>
      <select id={props.name} {...props}>
        {options.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({ label, checked, onChange, name = 'toggle' }) {
  return (
    <label className="toggle-row" htmlFor={name}>
      <span>{label}</span>
      <input
        id={name}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="toggle-control" aria-hidden="true" />
    </label>
  );
}
