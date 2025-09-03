import { Appointment } from '../models/Appointment';

export interface AppointmentRepository {
  savePending(a: Appointment): Promise<void>;
  updateStatus(id: string, status: Appointment['status']): Promise<void>;
  listByInsured(insuredId: string): Promise<Appointment[]>;
}
