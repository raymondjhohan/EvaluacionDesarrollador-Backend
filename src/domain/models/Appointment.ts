export type AppointmentStatus = 'pending' | 'completed';

export interface Appointment {
  id: string;
  insuredId: string;
  scheduleId: number;
  countryISO: 'PE' | 'CL';
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
}
