import { APIGatewayProxyHandlerV2, SQSHandler } from 'aws-lambda';
import { CreateAppointment } from '../application/usecases/CreateAppointment';
import { ListAppointmentsByInsured } from '../application/usecases/ListAppointmentsByInsured';
import { DynamoAppointmentRepository } from '../infra/dynamodb/DynamoAppointmentRepository';

const repo = new DynamoAppointmentRepository();

export const handler: APIGatewayProxyHandlerV2 & SQSHandler = (async (event: any) => {
  // If it's SQS event (confirmations)
  if (event.Records && Array.isArray(event.Records)) {
    for (const rec of event.Records) {
      const body = JSON.parse(rec.body);
      const detail = body.detail || body; // EventBridge to SQS delivers {"version":..,"detail":{...}} by default
      if (detail?.id) {
        await repo.updateStatus(detail.id, 'completed');
      }
    }
    return { statusCode: 200, body: 'OK' };
  }

  // HTTP routes
  if (event.requestContext?.http?.method === 'POST' && event.rawPath?.endsWith('/appointments')) {
    const payload = JSON.parse(event.body || '{}');
    const uc = new CreateAppointment(repo);
    try {
      const result = await uc.execute(payload);
      return { statusCode: 202, body: JSON.stringify(result) };
    } catch (e: any) {
      return { statusCode: 400, body: JSON.stringify({ message: e.message }) };
    }
  }

  if (event.requestContext?.http?.method === 'GET' && event.pathParameters?.insuredId) {
    const uc = new ListAppointmentsByInsured(repo);
    const res = await uc.execute(event.pathParameters.insuredId);
    return { statusCode: 200, body: JSON.stringify(res) };
  }

  return { statusCode: 404, body: 'Not found' };
}) as any;
