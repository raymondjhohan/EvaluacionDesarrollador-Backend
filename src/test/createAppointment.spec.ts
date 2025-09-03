import { CreateAppointment } from '../application/usecases/CreateAppointment';
import { AppointmentRepository } from '../domain/repositories/AppointmentRepository';

class InMemoryRepo implements AppointmentRepository {
  items: any[] = [];
  async savePending(a: any) { this.items.push(a); }
  async updateStatus() { /* noop */ }
  async listByInsured(i: string) { return this.items.filter(x => x.insuredId === i); }
}

test('CreateAppointment validates and stores pending', async () => {
  const repo = new InMemoryRepo();
  const uc = new CreateAppointment(repo);
  const res = await uc.execute({ insuredId: '01234', scheduleId: 100, countryISO: 'PE' });
  expect(res.status).toBe('pending');
  expect(repo.items[0]).toBeDefined();
});
