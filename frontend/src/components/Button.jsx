import { Link } from 'react-router-dom';

export function Button({
  children,
  to,
  variant = 'primary',
  className = '',
  ...props
}) {
  const classes = `button button-${variant} ${className}`.trim();
  return to ? (
    <Link className={classes} to={to} {...props}>
      {children}
    </Link>
  ) : (
    <button className={classes} type={props.type || 'button'} {...props}>
      {children}
    </button>
  );
}

export function IconButton({ label, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`icon-button ${className}`.trim()}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  );
}
