import { Injectable } from '@nestjs/common';

type Listener = (id: number) => Promise<void>;

/**
 * Registro de reacciones a cambios de una edición (mismo patrón que los registros de la referencia):
 * Inscripciones se suscribe y Ediciones no necesita conocerlo.
 */
@Injectable()
export class EdicionHooks {
  private readonly cupoListeners: Listener[] = [];
  private readonly ofertaCupoListeners: Listener[] = [];
  private readonly canceladaListeners: Listener[] = [];

  onCupoChanged(listener: Listener): void {
    this.cupoListeners.push(listener);
  }

  onOfertaCupoChanged(listener: Listener): void {
    this.ofertaCupoListeners.push(listener);
  }

  onCancelada(listener: Listener): void {
    this.canceladaListeners.push(listener);
  }

  async cupoChanged(edicionId: number): Promise<void> {
    for (const listener of this.cupoListeners) await listener(edicionId);
  }

  async ofertaCupoChanged(ofertaId: number): Promise<void> {
    for (const listener of this.ofertaCupoListeners) await listener(ofertaId);
  }

  async cancelada(edicionId: number): Promise<void> {
    for (const listener of this.canceladaListeners) await listener(edicionId);
  }
}
