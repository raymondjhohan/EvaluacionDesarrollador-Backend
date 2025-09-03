import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

const client = new EventBridgeClient({});

export async function putConfirmationEvent(detail: any) {
  await client.send(new PutEventsCommand({
    Entries: [{
      Source: 'appointments',
      DetailType: 'AppointmentConfirmed',
      Detail: JSON.stringify(detail)
    }]
  }));
}
