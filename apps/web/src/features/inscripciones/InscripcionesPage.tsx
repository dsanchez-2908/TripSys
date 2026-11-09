import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { INSCRIPCION_ESTADOS, type InscripcionEstado } from '../../api/inscripciones';
import { FilterSelect } from '../../components/FilterSelect';
import { PageActions } from '../../components/layout/PageActions';
import { edicionesQueryOptions } from '../ediciones/ediciones.queries';
import { useMe } from '../session/session.queries';
import { INSCRIPCION_LABELS } from '../status/StatusChips';
import { InscripcionDrawer } from './InscripcionDrawer';
import { inscripcionesQueryOptions } from './inscripciones.queries';
import { canManageInscripciones } from './inscripciones.rules';
import { InscripcionesTable } from './InscripcionesTable';
import { NuevaInscripcionDialog } from './NuevaInscripcionDialog';

/** Inscripciones de todas las ediciones. Administración opera; Supervisión y Contaduría consultan. */
export function InscripcionesPage() {
  const { role } = useMe();
  const [estado, setEstado] = useState('');
  const [edicionId, setEdicionId] = useState('');
  const [propuestaId, setPropuestaId] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);

  const { data: ediciones } = useQuery(edicionesQueryOptions);
  const { data, isFetching, error } = useQuery({
    ...inscripcionesQueryOptions({
      estado: (estado || undefined) as InscripcionEstado | undefined,
      edicionId: edicionId ? Number(edicionId) : undefined,
      propuestaId: propuestaId ? Number(propuestaId) : undefined,
    }),
    placeholderData: (previous) => previous,
  });
  if (error) throw error;

  const propuestaOptions = useMemo(() => {
    const unique = new Map((ediciones ?? []).map((edicion) => [edicion.propuestaId, edicion.propuesta]));
    return [...unique].map(([value, label]) => ({ value: String(value), label }));
  }, [ediciones]);
  const edicionOptions = (ediciones ?? [])
    .filter((edicion) => propuestaId === '' || String(edicion.propuestaId) === propuestaId)
    .map((edicion) => ({ value: String(edicion.id), label: `${edicion.propuesta} · ${edicion.nombre}` }));

  return (
    <>
      {canManageInscripciones(role) && (
        <PageActions>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => NuevaInscripcionDialog.call({})}>
            Nueva inscripción
          </Button>
        </PageActions>
      )}
      <Stack sx={{ flex: 1, minHeight: 0 }}>
        <InscripcionesTable
          inscripciones={data ?? []}
          loading={isFetching}
          onOpen={setOpenId}
          extraToolbar={
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <FilterSelect
                label="Estado"
                value={estado}
                onChange={setEstado}
                options={INSCRIPCION_ESTADOS.map((value) => ({ value, label: INSCRIPCION_LABELS[value] }))}
                minWidth={190}
              />
              <FilterSelect
                label="Propuesta"
                value={propuestaId}
                onChange={(value) => {
                  setPropuestaId(value);
                  setEdicionId('');
                }}
                options={propuestaOptions}
                minWidth={200}
              />
              <FilterSelect label="Edición" value={edicionId} onChange={setEdicionId} options={edicionOptions} minWidth={220} />
            </Stack>
          }
        />
      </Stack>
      <InscripcionDrawer inscripcionId={openId} onClose={() => setOpenId(null)} />
      <NuevaInscripcionDialog />
    </>
  );
}
