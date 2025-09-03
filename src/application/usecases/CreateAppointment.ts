import { z } from 'zod';
import { randomUUID } from 'crypto';
import { AppointmentRepository } from '../../domain/repositories/AppointmentRepository';
import { Appointment } from '../../domain/models/Appointment';
import { publishToCountry } from '../../infra/sns/SnsPublisher';

export const CreateAppointmentSchema = z.object({
  insuredId: z.string().regex(/^[0-9]{5}$/),
  scheduleId: z.number().int(),
  countryISO: z.enum(['PE','CL'])
});

export type CreateAppointmentInput = z.infer<typeof CreateAppointmentSchema>;

export class CreateAppointment {
  constructor(private repo: AppointmentRepository) {}

  async execute(input: CreateAppointmentInput) {
    const data = CreateAppointmentSchema.parse(input);
    const id = randomUUID();
    const now = new Date().toISOString();
    const appointment: Appointment = {
      id,
      insuredId: data.insuredId,
      scheduleId: data.scheduleId,
      countryISO: data.countryISO,
      status: 'pending',
      createdAt: now,
      updatedAt: now
    };
    await this.repo.savePending(appointment);

    await publishToCountry({
      id,
      insuredId: data.insuredId,
      scheduleId: data.scheduleId,
      countryISO: data.countryISO
    });

    return { id, status: 'pending' as const };
  }
}
