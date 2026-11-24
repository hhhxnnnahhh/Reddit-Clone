function FormField({ label, name, type = 'text', value, onChange, error }) {
  return (
    <div className="mb-4">
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        className={`w-full rounded-full border bg-page px-4 py-3 text-sm text-text outline-none focus:border-link ${
          error ? 'border-primary' : 'border-border'
        }`}
      />
      {error && <p className="mt-1 text-xs text-primary">{error}</p>}
    </div>
  )
}

export default FormField
