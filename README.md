# SIGEP

Sistema de Administración Hospitalaria para la Gestión de Pacientes. Backend Spring Boot, frontend Angular y base PostgreSQL.

## Qué hace

- Ingreso y registro de usuarios.
- Roles: administración, recepción y calidad.
- Alta, consulta, modificación, baja y eliminación de pacientes.
- Plantel médico, citas y revisiones de calidad del padrón.

## Requisitos

- JDK 21 o superior
- Maven 3.9
- Node.js 20 o superior
- PostgreSQL 16 o superior

## Base de datos

Crear la base y el usuario, y ejecutar el script:

```sql
CREATE USER sigep WITH PASSWORD 'sigep';
CREATE DATABASE sigep OWNER sigep;
```

```bash
psql -h localhost -U sigep -d sigep -f database/sigep.sql
```

El script está en `database/sigep.sql`. Se puede volver a ejecutar.

La aplicación espera esta conexión:

- url: `jdbc:postgresql://localhost:5432/sigep`
- usuario: `sigep`
- contraseña: `sigep`

## Ejecutar

```bash
cd backend
mvn spring-boot:run
```

```bash
cd frontend
npm install
npm start
```

Abrir http://localhost:4200

En Windows, `iniciar.ps1` levanta el PostgreSQL local de SIGEP (si existe el clúster), aplica el script y abre backend y frontend.

## Usuarios de demostración

| Usuario | Contraseña | Rol |
|---|---|---|
| admin | Admin123! | Administración |
| recepcion | User123! | Recepción |
| calidad | Quality123! | Calidad |

El registro público crea un usuario de recepción. Solo administración cambia roles.
