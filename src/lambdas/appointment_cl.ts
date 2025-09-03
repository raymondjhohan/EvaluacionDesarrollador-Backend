import { SQSHandler } from 'aws-lambda';
import { getConnectionFromEnv } from '../infra/rds/MySqlClient';
import { putConfirmationEvent } from '../infra/eventbridge/EventBus';

export const handler: SQSHandler = async (event) => {
  const pool = getConnectionFromEnv();
  for (const rec of event.Records) {
    const msg = JSON.parse(rec.body);
    const item = JSON.parse(msg.Message || rec.body); // if RawMessageDelivery=false
    const { id, insuredId, scheduleId } = item;

    await pool.query(
      'INSERT INTO appointments (id, insured_id, schedule_id, country_iso, created_at) VALUES (?, ?, ?, "CL", NOW())',
      [id, insuredId, scheduleId]
    );

    await putConfirmationEvent({ id, countryISO: 'CL' });
  }
};
