CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(40) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'USER', 'QUALITY')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patients (
    id BIGSERIAL PRIMARY KEY,
    document_number VARCHAR(20) NOT NULL UNIQUE,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    age INTEGER NOT NULL CHECK (age BETWEEN 0 AND 120),
    sex VARCHAR(20) NOT NULL CHECK (sex IN ('Masculino', 'Femenino', 'Otro')),
    phone VARCHAR(30) NOT NULL,
    address VARCHAR(200) NOT NULL,
    blood_type VARCHAR(5),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVO' CHECK (status IN ('ACTIVO', 'INACTIVO')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctors (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    specialty VARCHAR(80) NOT NULL,
    license_number VARCHAR(40) NOT NULL UNIQUE,
    phone VARCHAR(30) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS appointments (
    id BIGSERIAL PRIMARY KEY,
    patient_id BIGINT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
    doctor_id BIGINT NOT NULL REFERENCES doctors (id),
    scheduled_at TIMESTAMP NOT NULL,
    reason VARCHAR(200) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADA' CHECK (status IN ('PROGRAMADA', 'ATENDIDA', 'CANCELADA'))
);

CREATE TABLE IF NOT EXISTS quality_reviews (
    id BIGSERIAL PRIMARY KEY,
    patient_id BIGINT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
    reviewer_id BIGINT NOT NULL REFERENCES users (id),
    score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
    finding VARCHAR(400) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO users (id, username, email, password, full_name, role, active, created_at)
VALUES
    (1, 'admin', 'admin@sigep.local', '$2a$10$4hSumP3HPNUTn0lyUayKT..cciY5JVOrl5CEJWveq/OoVwhlVRZym', 'Tadeo Ramírez', 'ADMIN', TRUE, TIMESTAMP '2026-11-02 08:00:00'),
    (2, 'recepcion', 'recepcion@sigep.local', '$2a$10$BgXUvwI99YxsikMR1G6LKOhEeFz1d9Yja91wl7pVUYt0L1yRIKykK', 'Merlina Acosta', 'USER', TRUE, TIMESTAMP '2026-11-02 08:05:00'),
    (3, 'calidad', 'calidad@sigep.local', '$2a$10$ByapPCgoh2Elgzr0VPSFLeFMQrwcqKUe8N32RSmgMonX7aHc4Hg2q', 'César Cubilla', 'QUALITY', TRUE, TIMESTAMP '2026-11-02 08:10:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO patients (id, document_number, first_name, last_name, age, sex, phone, address, blood_type, status, created_at, updated_at)
VALUES
    (1, '4567891', 'María Elena', 'Benítez', 34, 'Femenino', '0981123456', 'Av. España 1240, Asunción', 'O+', 'ACTIVO', TIMESTAMP '2026-11-10 09:15:00', TIMESTAMP '2026-11-10 09:15:00'),
    (2, '3892210', 'José Ramón', 'Acosta', 58, 'Masculino', '0981555090', 'Calle Palma 812, Asunción', 'A+', 'ACTIVO', TIMESTAMP '2026-11-12 11:40:00', TIMESTAMP '2026-11-18 16:05:00'),
    (3, '6120044', 'Lucía', 'Ferreira', 7, 'Femenino', '0971442201', 'Mcal. López 3500, San Lorenzo', 'B+', 'ACTIVO', TIMESTAMP '2026-11-15 14:20:00', TIMESTAMP '2026-11-15 14:20:00'),
    (4, '2109983', 'Carlos', 'Maidana', 71, 'Masculino', '0981667788', 'Iturbe 455, Fernando de la Mora', 'O-', 'ACTIVO', TIMESTAMP '2026-11-18 08:50:00', TIMESTAMP '2026-11-28 10:12:00'),
    (5, '5344102', 'Ana Sofía', 'Galeano', 29, 'Femenino', '0991883002', 'Eusebio Ayala 2011, Asunción', 'AB+', 'ACTIVO', TIMESTAMP '2026-11-22 17:05:00', TIMESTAMP '2026-11-22 17:05:00'),
    (6, '3017765', 'Pedro', 'Villalba', 45, 'Masculino', '0981330091', 'Rca. Argentina 900, Lambaré', NULL, 'INACTIVO', TIMESTAMP '2026-11-08 10:00:00', TIMESTAMP '2026-11-25 12:30:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO doctors (id, full_name, specialty, license_number, phone, active)
VALUES
    (1, 'Dra. Elena Martínez', 'Cardiología', 'MED-10442', '021445100', TRUE),
    (2, 'Dr. Hugo Benítez', 'Pediatría', 'MED-22810', '021445220', TRUE),
    (3, 'Dra. Camila Rojas', 'Clínica Médica', 'MED-17330', '021445318', TRUE),
    (4, 'Dr. Andrés Duarte', 'Traumatología', 'MED-30991', '021445404', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO appointments (id, patient_id, doctor_id, scheduled_at, reason, status)
VALUES
    (1, 2, 4, TIMESTAMP '2026-12-01 11:30:00', 'Control de traumatología de rodilla', 'PROGRAMADA'),
    (2, 3, 2, TIMESTAMP '2026-12-01 15:00:00', 'Control pediátrico de crecimiento', 'PROGRAMADA'),
    (3, 1, 1, TIMESTAMP '2026-12-02 09:00:00', 'Control cardiológico', 'PROGRAMADA'),
    (4, 4, 3, TIMESTAMP '2026-11-28 10:00:00', 'Consulta clínica por hipertensión', 'ATENDIDA'),
    (5, 5, 1, TIMESTAMP '2026-11-30 16:30:00', 'Evaluación prequirúrgica', 'CANCELADA')
ON CONFLICT (id) DO NOTHING;

INSERT INTO quality_reviews (id, patient_id, reviewer_id, score, finding, created_at)
VALUES
    (1, 4, 3, 4, 'Contacto y domicilio completos. El grupo sanguíneo se corrigió después del primer registro.', TIMESTAMP '2026-11-28 13:10:00'),
    (2, 2, 3, 3, 'Teléfono verificado. La dirección quedó menos precisa que en el padrón anterior.', TIMESTAMP '2026-11-20 09:45:00')
ON CONFLICT (id) DO NOTHING;

SELECT setval('users_id_seq', (SELECT COALESCE(MAX(id), 1) FROM users));
SELECT setval('patients_id_seq', (SELECT COALESCE(MAX(id), 1) FROM patients));
SELECT setval('doctors_id_seq', (SELECT COALESCE(MAX(id), 1) FROM doctors));
SELECT setval('appointments_id_seq', (SELECT COALESCE(MAX(id), 1) FROM appointments));
SELECT setval('quality_reviews_id_seq', (SELECT COALESCE(MAX(id), 1) FROM quality_reviews));
