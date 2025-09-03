import { AppointmentRepository } from '../../domain/repositories/AppointmentRepository';

export class ListAppointmentsByInsured {
  constructor(private repo: AppointmentRepository) {}
  async execute(insuredId: string) {
    return { items: await this.repo.listByInsured(insuredId) };
  }
}
