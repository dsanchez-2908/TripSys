import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import {
  getListaEsperaResumen,
  type ListaEsperaContactosFilter,
  listListaEsperaContactos,
} from '../../api/lista-espera';

export const listaEsperaResumenQueryOptions = queryOptions({
  queryKey: ['lista-espera', 'resumen'],
  queryFn: getListaEsperaResumen,
});

export const listaEsperaContactosQueryOptions = (filter: ListaEsperaContactosFilter) =>
  queryOptions({
    queryKey: ['lista-espera', 'contactos', filter],
    queryFn: () => listListaEsperaContactos(filter),
    placeholderData: keepPreviousData,
  });
