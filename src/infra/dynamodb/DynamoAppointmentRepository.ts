import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { Appointment } from '../../domain/models/Appointment';
import { AppointmentRepository } from '../../domain/repositories/AppointmentRepository';

const TableName = process.env.DYNAMO_TABLE || 'appointments';
const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export class DynamoAppointmentRepository implements AppointmentRepository {
  async savePending(a: Appointment): Promise<void> {
    await client.send(new PutCommand({ TableName, Item: a }));
  }
  async updateStatus(id: string, status: Appointment['status']): Promise<void> {
    await client.send(new UpdateCommand({
      TableName,
      Key: { id },
      UpdateExpression: 'SET #s = :s, updatedAt = :u',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: { ':s': status, ':u': new Date().toISOString() }
    }));
  }
  async listByInsured(insuredId: string): Promise<Appointment[]> {
    const res = await client.send(new QueryCommand({
      TableName,
      IndexName: 'byInsured',
      KeyConditionExpression: 'insuredId = :i',
      ExpressionAttributeValues: { ':i': insuredId }
    }));
    return (res.Items as Appointment[]) || [];
  }
}
