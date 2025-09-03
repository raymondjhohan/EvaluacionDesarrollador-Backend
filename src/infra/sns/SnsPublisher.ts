import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

const client = new SNSClient({});
const topicArn = process.env.SNS_TOPIC_ARN!;

export async function publishToCountry(payload: { id: string; insuredId: string; scheduleId: number; countryISO: 'PE'|'CL'; }) {
  await client.send(new PublishCommand({
    TopicArn: topicArn,
    Message: JSON.stringify(payload),
    MessageAttributes: {
      countryISO: { DataType: 'String', StringValue: payload.countryISO }
    }
  }));
}
