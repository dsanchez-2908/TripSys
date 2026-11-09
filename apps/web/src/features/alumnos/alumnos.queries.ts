import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  addNovedad,
  type AlumnoPerfilInput,
  createAlumno,
  getAlumno,
  getAlumnoPerfil,
  getAsistenciasDeAlumno,
  getTrayectoria,
  listAlumnos,
  listNovedades,
  resetAlumnoPassword,
  saveAlumnoPerfil,
  type UpdateAlumnoInput,
  updateAlumno,
  uploadAlumnoFoto,
} from '../../api/alumnos';

export const alumnosQueryOptions = queryOptions({
  queryKey: ['alumnos'],
  queryFn: listAlumnos,
});

export const alumnoQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['alumnos', id], queryFn: () => getAlumno(id) });

export const alumnoPerfilQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['alumnos', id, 'perfil'], queryFn: () => getAlumnoPerfil(id) });

export const trayectoriaQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['alumnos', id, 'trayectoria'], queryFn: () => getTrayectoria(id) });

export const asistenciasDeAlumnoQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['alumnos', id, 'asistencias'], queryFn: () => getAsistenciasDeAlumno(id) });

export const novedadesQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['alumnos', id, 'novedades'], queryFn: () => listNovedades(id) });

export function useCreateAlumno() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAlumno,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: alumnosQueryOptions.queryKey }),
  });
}

export function useUpdateAlumno(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateAlumnoInput) => updateAlumno(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: alumnosQueryOptions.queryKey }),
  });
}

export function useSaveAlumnoPerfil(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AlumnoPerfilInput) => saveAlumnoPerfil(id, input),
    onSuccess: (perfil) => {
      queryClient.setQueryData(alumnoPerfilQueryOptions(id).queryKey, perfil);
      return queryClient.invalidateQueries({ queryKey: alumnoQueryOptions(id).queryKey, exact: true });
    },
  });
}

export function useAddNovedad(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (texto: string) => addNovedad(id, texto),
    onSuccess: (novedades) => queryClient.setQueryData(novedadesQueryOptions(id).queryKey, novedades),
  });
}

export function useUploadAlumnoFoto(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadAlumnoFoto(id, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: alumnoQueryOptions(id).queryKey, exact: true }),
  });
}

export const resetAlumnoPasswordFn = (id: number) => (password: string) =>
  resetAlumnoPassword(id, password);
