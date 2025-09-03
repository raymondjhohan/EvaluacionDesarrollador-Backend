import type { AWS } from '@serverless/typescript';

const region = process.env.REGION || 'us-east-1';

const serverlessConfiguration: AWS = {
  service: 'appointment-backend-serverless',
  frameworkVersion: '3',
  configValidationMode: 'error',
  plugins: ['serverless-esbuild'],
  provider: {
    name: 'aws',
    runtime: 'nodejs20.x',
    region,
    memorySize: 256,
    environment: {
      DYNAMO_TABLE: '${env:DYNAMO_TABLE, "appointments"}',
      SNS_TOPIC_ARN: { 'Ref': 'AppointmentsTopic' },
      REGION: region,
      CONFIRMATIONS_QUEUE_URL: { 'Ref': 'ConfirmationsQueue' },
      CONFIRMATIONS_QUEUE_ARN: { 'Fn::GetAtt': ['ConfirmationsQueue', 'Arn'] }
    },
    iamRoleStatements: [
      {
        Effect: 'Allow',
        Action: [
          'dynamodb:PutItem','dynamodb:UpdateItem','dynamodb:Query','dynamodb:GetItem','dynamodb:Scan'
        ],
        Resource: [{ 'Fn::GetAtt': ['AppointmentsTable', 'Arn'] }]
      },
      {
        Effect: 'Allow',
        Action: ['sns:Publish'],
        Resource: [{ 'Ref': 'AppointmentsTopic' }]
      },
      {
        Effect: 'Allow',
        Action: ['sqs:SendMessage','sqs:ReceiveMessage','sqs:DeleteMessage','sqs:GetQueueAttributes'],
        Resource: [
          { 'Fn::GetAtt': ['QueuePE', 'Arn'] },
          { 'Fn::GetAtt': ['QueueCL', 'Arn'] },
          { 'Fn::GetAtt': ['ConfirmationsQueue', 'Arn'] }
        ]
      },
      {
        Effect: 'Allow',
        Action: ['events:PutEvents'],
        Resource: '*'
      }
    ]
  },
  package: { individually: true },
  functions: {
    appointment: {
      handler: 'src/lambdas/appointment.handler',
      events: [
        { httpApi: { method: 'POST', path: '/appointments' } },
        { httpApi: { method: 'GET', path: '/appointments/{insuredId}' } },
        // SQS trigger for confirmations
        {
          sqs: {
            arn: { 'Fn::GetAtt': ['ConfirmationsQueue','Arn'] },
            batchSize: 5
          }
        }
      ]
    },
    appointment_pe: {
      handler: 'src/lambdas/appointment_pe.handler',
      environment: {
        RDS_HOST: '${env:RDS_PE_HOST}',
        RDS_PORT: '${env:RDS_PE_PORT, "3306"}',
        RDS_USER: '${env:RDS_PE_USER}',
        RDS_PASSWORD: '${env:RDS_PE_PASSWORD}',
        RDS_DATABASE: '${env:RDS_PE_DATABASE}'
      },
      events: [
        { sqs: { arn: { 'Fn::GetAtt': ['QueuePE','Arn'] }, batchSize: 5 } }
      ]
    },
    appointment_cl: {
      handler: 'src/lambdas/appointment_cl.handler',
      environment: {
        RDS_HOST: '${env:RDS_CL_HOST}',
        RDS_PORT: '${env:RDS_CL_PORT, "3306"}',
        RDS_USER: '${env:RDS_CL_USER}',
        RDS_PASSWORD: '${env:RDS_CL_PASSWORD}',
        RDS_DATABASE: '${env:RDS_CL_DATABASE}'
      },
      events: [
        { sqs: { arn: { 'Fn::GetAtt': ['QueueCL','Arn'] }, batchSize: 5 } }
      ]
    }
  },
  resources: {
    Resources: {
      AppointmentsTable: {
        Type: 'AWS::DynamoDB::Table',
        Properties: {
          TableName: '${env:DYNAMO_TABLE, "appointments"}',
          BillingMode: 'PAY_PER_REQUEST',
          AttributeDefinitions: [
            { AttributeName: 'id', AttributeType: 'S' },
            { AttributeName: 'insuredId', AttributeType: 'S' }
          ],
          KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
          GlobalSecondaryIndexes: [
            {
              IndexName: 'byInsured',
              KeySchema: [{ AttributeName: 'insuredId', KeyType: 'HASH' }],
              Projection: { ProjectionType: 'ALL' }
            }
          ]
        }
      },
      AppointmentsTopic: {
        Type: 'AWS::SNS::Topic',
        Properties: { TopicName: 'appointments-topic' }
      },
      QueuePE: {
        Type: 'AWS::SQS::Queue',
        Properties: { QueueName: 'SQS_PE' }
      },
      QueueCL: {
        Type: 'AWS::SQS::Queue',
        Properties: { QueueName: 'SQS_CL' }
      },
      ConfirmationsQueue: {
        Type: 'AWS::SQS::Queue',
        Properties: { QueueName: 'SQS_CONFIRMATIONS' }
      },
      SubPE: {
        Type: 'AWS::SNS::Subscription',
        Properties: {
          Protocol: 'sqs',
          TopicArn: { Ref: 'AppointmentsTopic' },
          Endpoint: { 'Fn::GetAtt': ['QueuePE','Arn'] },
          FilterPolicy: { countryISO: ['PE'] },
          RawMessageDelivery: true
        }
      },
      SubCL: {
        Type: 'AWS::SNS::Subscription',
        Properties: {
          Protocol: 'sqs',
          TopicArn: { Ref: 'AppointmentsTopic' },
          Endpoint: { 'Fn::GetAtt': ['QueueCL','Arn'] },
          FilterPolicy: { countryISO: ['CL'] },
          RawMessageDelivery: true
        }
      },
      QueuePEPolicy: {
        Type: 'AWS::SQS::QueuePolicy',
        Properties: {
          Queues: [{ Ref: 'QueuePE' }],
          PolicyDocument: {
            Version: '2012-10-17',
            Statement: [{
              Effect: 'Allow',
              Principal: '*',
              Action: 'SQS:SendMessage',
              Resource: { 'Fn::GetAtt': ['QueuePE','Arn'] },
              Condition: {
                ArnEquals: { 'aws:SourceArn': { Ref: 'AppointmentsTopic' } }
              }
            }]
          }
        }
      },
      QueueCLPolicy: {
        Type: 'AWS::SQS::QueuePolicy',
        Properties: {
          Queues: [{ Ref: 'QueueCL' }],
          PolicyDocument: {
            Version: '2012-10-17',
            Statement: [{
              Effect: 'Allow',
              Principal: '*',
              Action: 'SQS:SendMessage',
              Resource: { 'Fn::GetAtt': ['QueueCL','Arn'] },
              Condition: {
                ArnEquals: { 'aws:SourceArn': { Ref: 'AppointmentsTopic' } }
              }
            }]
          }
        }
      },
      // EventBridge rule: send confirmations to SQS_CONFIRMATIONS
      ConfirmationRule: {
        Type: 'AWS::Events::Rule',
        Properties: {
          Name: 'appointment-confirmations-rule',
          EventPattern: {
            source: ['appointments'],
            'detail-type': ['AppointmentConfirmed']
          },
          Targets: [
            {
              Arn: { 'Fn::GetAtt': ['ConfirmationsQueue','Arn'] },
              Id: 'to-confirmations-sqs'
            }
          ]
        }
      },
      PermissionEventsToSQS: {
        Type: 'AWS::SQS::QueuePolicy',
        Properties: {
          Queues: [{ Ref: 'ConfirmationsQueue' }],
          PolicyDocument: {
            Version: '2012-10-17',
            Statement: [{
              Effect: 'Allow',
              Principal: {'Service': 'events.amazonaws.com'},
              Action: 'SQS:SendMessage',
              Resource: { 'Fn::GetAtt': ['ConfirmationsQueue','Arn'] }
            }]
          }
        }
      }
    }
  },
  custom: {
    esbuild: {
      bundle: true,
      minify: false,
      sourcemap: true,
      target: 'node20',
      platform: 'node',
      concurrency: 10,
      external: ['mysql2']
    }
  }
};

module.exports = serverlessConfiguration;
