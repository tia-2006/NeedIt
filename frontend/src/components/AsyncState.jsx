import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button.jsx';

export function LoadingState({ message = 'Loading items…' }) {
  return (
    <div className="async-state" role="status">
      <LoaderCircle className="async-spinner" size={20} />
      <span>{message}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="async-state async-error" role="alert">
      <AlertCircle size={20} />
      <span>{message}</span>
      {onRetry && (
        <Button type="button" variant="outline" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </Button>
      )}
    </div>
  );
}
