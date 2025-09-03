-- Bases por país
CREATE DATABASE IF NOT EXISTS appointments_pe;
CREATE DATABASE IF NOT EXISTS appointments_cl;

-- Tabla común
CREATE TABLE IF NOT EXISTS appointments_pe.appointments (
  id VARCHAR(64) PRIMARY KEY,
  insured_id VARCHAR(10) NOT NULL,
  schedule_id INT NOT NULL,
  country_iso CHAR(2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointments_cl.appointments (
  id VARCHAR(64) PRIMARY KEY,
  insured_id VARCHAR(10) NOT NULL,
  schedule_id INT NOT NULL,
  country_iso CHAR(2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Datos de ejemplo
INSERT INTO appointments_pe.appointments (id, insured_id, schedule_id, country_iso) VALUES
('demo-pe-1','01234',100,'PE') ON DUPLICATE KEY UPDATE insured_id=VALUES(insured_id);

INSERT INTO appointments_cl.appointments (id, insured_id, schedule_id, country_iso) VALUES
('demo-cl-1','01234',101,'CL') ON DUPLICATE KEY UPDATE insured_id=VALUES(insured_id);
