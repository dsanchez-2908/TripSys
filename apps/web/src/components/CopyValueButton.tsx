import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { notify } from './AppSnackbar';

type CopyValueButtonProps = {
  value: string;
  /** Qué se copia: arma el `aria-label` y el aviso («Alias copiado»). */
  label: string;
  /** Con texto es un botón común; sin texto, un botón de ícono. */
  text?: string;
  size?: 'small' | 'medium';
};

/** Copia un valor al portapapeles y lo confirma con un aviso. */
export function CopyValueButton({ value, label, text, size = 'small' }: CopyValueButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      notify.success(`${label} copiado.`);
    } catch {
      notify.error('No se pudo copiar. Seleccionalo y copialo a mano.');
    }
  }

  const icon = copied ? <Check size={14} /> : <Copy size={14} />;

  if (text) {
    return (
      <Button size={size} color="inherit" startIcon={icon} onClick={copy}>
        {text}
      </Button>
    );
  }

  return (
    <Tooltip title={`Copiar ${label}`}>
      <IconButton size={size} aria-label={`Copiar ${label}`} onClick={copy}>
        {icon}
      </IconButton>
    </Tooltip>
  );
}
