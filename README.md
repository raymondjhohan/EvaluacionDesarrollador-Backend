Este proyecto implementa la arquitectura solicitada con AWS: API Gateway + Lambda + DynamoDB + SNS + SQS + EventBridge + (RDS MySQL existente).  
Incluye:
- 2 endpoints (`POST /appointments`, `GET /appointments/{insuredId}`)
- Persistencia inicial en DynamoDB con estado `pending`
- Envío vía SNS con *filter policy* por país a SQS_PE y SQS_CL
- Lambdas `appointment_pe` y `appointment_cl` leen de su SQS, registran en RDS y publican un evento de confirmación en EventBridge
- EventBridge enruta a `SQS_CONFIRMATIONS`
- Lambda `appointment` (misma función) consume confirmaciones desde SQS y actualiza a `completed` en DynamoDB
- Principios SOLID + arquitectura limpia (capas domain / application / infra) y patrón **Strategy** por país
- OpenAPI/Swagger en `openapi.yaml`
- Pruebas unitarias básicas con Jest
- Script SQL de ejemplo y `docker-compose.yml` para levantar MySQL local

Nota: El RDS ya existe. Configure las credenciales por variables de entorno.

Variables de entorno más importantes:
Se Defíne en AWS o en `.env` (para local/offline si lo usa):
```
DYNAMO_TABLE=appointments
SNS_TOPIC_ARN=  # autogenerado por Serverless en deploy
REGION=us-east-1

Conexión RDS por país (o use MySQL local con docker-compose):
RDS_PE_HOST=localhost
RDS_PE_PORT=3306
RDS_PE_USER=root
RDS_PE_PASSWORD=example
RDS_PE_DATABASE=appointments_pe

RDS_CL_HOST=localhost
RDS_CL_PORT=3306
RDS_CL_USER=root
RDS_CL_PASSWORD=example
RDS_CL_DATABASE=appointments_cl
```

Despliegue:
bash
npm i
npm run deploy
```

Endpoints:
- `POST /appointments`  
  Crea un agendamiento. Body:
  ```json
  {
    "insuredId": "01234",
    "scheduleId": 100,
    "countryISO": "PE"
  }
  ```

- `GET /appointments/{insuredId}`  
  Lista todas las peticiones del asegurado (y su estado).

Pruebas:
bash
npm test
```

Local (MySQL con Docker):
En `scripts/init.sql` hay esquema de ejemplo y datos. El `docker-compose.yml` levanta 2 bases (PE/CL).
```bash
docker compose -f scripts/docker-compose.yml up -d
```

Estructura de carpetas:

  src/
  domain/         # Entidades y puertos
  application/    # Casos de uso
  infra/          # Adaptadores AWS/RDS
  lambdas/        # Handlers
openapi.yaml
serverless.ts
```

Seguridad:
- Validación con Zod
- Aislamiento por permisos IAM mínimos por recurso

Nota:
El código es conciso y funcional; sirve como base y se puede extender con lógica diferenciada por país cuando se requiera.
