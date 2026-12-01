import { Injectable } from '@nestjs/common';
import { AlumnosService } from '../alumnos/alumnos.service.js';
import { AsistenciaService } from '../asistencia/asistencia.service.js';
import { AutogestionService } from '../autogestion/autogestion.service.js';
import { BecasService } from '../becas/becas.service.js';
import { ConsultasService } from '../consultas/consultas.service.js';
import { Clock, todayInArgentina } from '../common/clock.js';
import { EdicionesService } from '../ediciones/ediciones.service.js';
import { InscripcionesService } from '../inscripciones/inscripciones.service.js';
import { PagosService } from '../pagos/pagos.service.js';
import type { CurrentUser } from '../users/current-user.js';

/** Un dashboard por rol, armado con los servicios de cada módulo (solo lectura). */
@Injectable()
export class DashboardService {
  constructor(
    private readonly alumnos: AlumnosService,
    private readonly ediciones: EdicionesService,
    private readonly inscripciones: InscripcionesService,
    private readonly pagos: PagosService,
    private readonly asistencia: AsistenciaService,
    private readonly autogestion: AutogestionService,
    private readonly becas: BecasService,
    private readonly consultas: ConsultasService,
    private readonly clock: Clock,
  ) {}

  async forUser(user: CurrentUser) {
    switch (user.role) {
      case 'ADMINISTRADOR':
        return this.admin();
      case 'SUPERVISOR':
        return this.supervisor();
      case 'CONTADURIA':
        return this.contaduria();
      case 'PROFESOR':
        return this.profesor(user);
      case 'ALUMNO':
        return this.alumno(user);
    }
  }

  private async admin() {
    const pendientes = await this.pagos.list({ estado: 'PENDIENTE' });
    const abiertas = (await this.ediciones.list({ estado: 'ABIERTA' })).filter((edicion) => edicion.disponibles === null || edicion.disponibles > 0);
    return {
      role: 'ADMINISTRADOR' as const,
      alumnosActivos: (await this.alumnos.list({ estado: 'ACTIVO' })).length,
      inscripcionesRecientes: (await this.inscripciones.list({})).slice(0, 8),
      pagosPendientesValidar: { total: pendientes.length, ultimos: pendientes.slice(0, 5) },
      edicionesConCupo: abiertas.slice(0, 8),
      edicionesConCupoTotal: abiertas.length,
      ...(await this.controlPanels()),
    };
  }

  /** Paneles de seguimiento que comparten Administración y Supervisión: asistencia sin cargar, becas por evaluar y lista de espera. */
  private async controlPanels() {
    const asistencia = await this.asistencia.pendientes();
    const becas = await this.becas.list({ estado: 'PENDIENTE' });
    const espera = await this.inscripciones.listaEsperaResumen();
    const consultas = await this.consultas.list({ estado: 'PENDIENTE' });
    return {
      consultasPendientes: { total: consultas.length, ultimas: consultas.slice(0, 5) },
      asistenciaPendiente: {
        totalClases: asistencia.totalClases,
        totalProfesores: asistencia.profesores.length,
        profesores: asistencia.profesores.slice(0, 8).map(({ clases: _clases, ...resumen }) => resumen),
      },
      becasPendientes: { total: becas.length, ultimas: becas.slice(0, 5) },
      listaEspera: {
        totalAlumnos: espera.reduce((sum, item) => sum + item.totalEnEspera, 0),
        propuestas: espera.slice(0, 8),
      },
    };
  }

  private async supervisor() {
    const activas = [...(await this.ediciones.list({ estado: 'EN_CURSO' })), ...(await this.ediciones.list({ estado: 'ABIERTA' }))];
    return {
      role: 'SUPERVISOR' as const,
      ocupacion: activas.map((edicion) => ({
        edicionId: edicion.id,
        edicion: edicion.nombre,
        propuesta: edicion.propuesta,
        cupoMaximo: edicion.cupoMaximo,
        ocupados: edicion.ocupados,
        // Sin cupo máximo no hay porcentaje de ocupación.
        porcentaje: edicion.cupoMaximo === null ? null : edicion.cupoMaximo === 0 ? 0 : Math.round((edicion.ocupados / edicion.cupoMaximo) * 100),
      })),
      listasEspera: activas.filter((edicion) => edicion.enEspera > 0).map((edicion) => ({
        edicionId: edicion.id,
        edicion: edicion.nombre,
        propuesta: edicion.propuesta,
        enEspera: edicion.enEspera,
      })),
      asistencia: await this.asistencia.resumenGeneral(),
      ...(await this.controlPanels()),
    };
  }

  private async contaduria() {
    const pendientes = await this.pagos.list({ estado: 'PENDIENTE' });
    const facturas = await this.pagos.listFacturas({ estado: 'PENDIENTE' });
    const vencidas = await this.pagos.cuotasVencidas();
    return {
      role: 'CONTADURIA' as const,
      pagosPendientesValidar: { total: pendientes.length, ultimos: pendientes.slice(0, 5) },
      facturasPendientes: { total: facturas.length, ultimas: facturas.slice(0, 5) },
      cuotasVencidas: { total: vencidas.length, ultimas: vencidas.slice(0, 5) },
    };
  }

  private async profesor(user: CurrentUser) {
    const today = todayInArgentina(this.clock);
    const proximas = await this.asistencia.proximasClases(user, 10);
    return {
      role: 'PROFESOR' as const,
      misEdiciones: await this.asistencia.misEdiciones(user),
      proximasClases: proximas,
      clasesDeHoy: proximas.filter((clase) => clase.fecha === today),
    };
  }

  private async alumno(user: CurrentUser) {
    const inscripciones = await this.autogestion.misInscripciones(user);
    const cuotasPendientes = inscripciones.flatMap((inscripcion) =>
      inscripcion.cuotas
        .filter((cuota) => cuota.estado === 'PENDIENTE')
        .map((cuota) => ({ ...cuota, propuesta: inscripcion.propuesta, edicion: inscripcion.edicion })),
    );
    const asistencias = await this.asistencia.deAlumno(user.alumnoId ?? -1);
    return {
      role: 'ALUMNO' as const,
      misPropuestas: inscripciones.filter((inscripcion) => ['PENDIENTE_PAGO', 'CONFIRMADA', 'LISTA_ESPERA'].includes(inscripcion.estado)),
      pagosPendientes: cuotasPendientes,
      proximasClases: await this.autogestion.proximasClases(user, 5),
      faltas: asistencias.faltasTotales,
      perfilCompleto: (await this.alumnos.ownLegajo(user)).perfilCompleto,
    };
  }
}
