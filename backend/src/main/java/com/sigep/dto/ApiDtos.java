package com.sigep.dto;

import com.sigep.domain.AppointmentStatus;
import com.sigep.domain.PatientStatus;
import com.sigep.domain.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public final class ApiDtos {
    private ApiDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "El usuario es obligatorio") String username,
            @NotBlank(message = "La contraseña es obligatoria") String password
    ) {
    }

    public record RegisterRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 120, message = "El nombre admite hasta 120 caracteres") String fullName,
            @NotBlank(message = "El usuario es obligatorio")
            @Size(min = 3, max = 40, message = "El usuario debe tener entre 3 y 40 caracteres") String username,
            @NotBlank(message = "El correo es obligatorio")
            @Email(message = "El correo no es válido")
            @Size(max = 120) String email,
            @NotBlank(message = "La contraseña es obligatoria")
            @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres") String password
    ) {
    }

    public record AuthResponse(String token, String username, String fullName, Role role) {
    }

    public record UserResponse(Long id, String username, String email, String fullName, Role role, boolean active) {
    }

    public record UserUpdateRequest(@NotNull(message = "El rol es obligatorio") Role role,
                                    @NotNull(message = "El estado es obligatorio") Boolean active) {
    }

    public record PatientRequest(
            @NotBlank(message = "El documento es obligatorio")
            @Size(max = 20, message = "El documento admite hasta 20 caracteres") String documentNumber,
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 80, message = "El nombre admite hasta 80 caracteres") String firstName,
            @NotBlank(message = "El apellido es obligatorio")
            @Size(max = 80, message = "El apellido admite hasta 80 caracteres") String lastName,
            @NotNull(message = "La edad es obligatoria")
            @Min(value = 0, message = "La edad no puede ser negativa")
            @Max(value = 120, message = "La edad no puede superar 120") Integer age,
            @NotBlank(message = "El sexo es obligatorio") String sex,
            @NotBlank(message = "El teléfono es obligatorio")
            @Size(max = 30, message = "El teléfono admite hasta 30 caracteres") String phone,
            @NotBlank(message = "La dirección es obligatoria")
            @Size(max = 200, message = "La dirección admite hasta 200 caracteres") String address,
            @Size(max = 5, message = "El grupo sanguíneo admite hasta 5 caracteres") String bloodType
    ) {
    }

    public record PatientResponse(
            Long id,
            String documentNumber,
            String firstName,
            String lastName,
            int age,
            String sex,
            String phone,
            String address,
            String bloodType,
            PatientStatus status,
            LocalDateTime createdAt
    ) {
    }

    public record PatientStatusRequest(@NotNull(message = "El estado es obligatorio") PatientStatus status) {
    }

    public record DoctorRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 120, message = "El nombre admite hasta 120 caracteres") String fullName,
            @NotNull(message = "Elegí una especialidad") Long specialtyId,
            @NotBlank(message = "La matrícula es obligatoria")
            @Size(max = 40, message = "La matrícula admite hasta 40 caracteres") String licenseNumber,
            @NotBlank(message = "El teléfono es obligatorio")
            @Size(max = 30, message = "El teléfono admite hasta 30 caracteres") String phone,
            Boolean active
    ) {
    }

    public record DoctorResponse(Long id, String fullName, Long specialtyId, String specialty, String licenseNumber, String phone, boolean active) {
    }

    public record SpecialtyRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 80, message = "El nombre admite hasta 80 caracteres") String name,
            Boolean active
    ) {
    }

    public record SpecialtyResponse(Long id, String name, boolean active) {
    }

    public record AuditResponse(
            Long id,
            LocalDateTime occurredAt,
            String actorName,
            String action,
            String entityName,
            Long entityId,
            String detail
    ) {
    }

    public record AppointmentRequest(
            @NotNull(message = "Elegí un paciente") Long patientId,
            @NotNull(message = "Elegí un médico") Long doctorId,
            @NotNull(message = "La fecha es obligatoria") LocalDateTime scheduledAt,
            @NotBlank(message = "El motivo es obligatorio")
            @Size(max = 200, message = "El motivo admite hasta 200 caracteres") String reason,
            AppointmentStatus status
    ) {
    }

    public record AppointmentResponse(
            Long id,
            Long patientId,
            String patientName,
            Long doctorId,
            String doctorName,
            String specialty,
            LocalDateTime scheduledAt,
            String reason,
            AppointmentStatus status
    ) {
    }

    public record QualityRequest(
            @NotNull(message = "Elegí un paciente") Long patientId,
            @NotNull(message = "La puntuación es obligatoria")
            @Min(value = 1, message = "La puntuación mínima es 1")
            @Max(value = 5, message = "La puntuación máxima es 5") Integer score,
            @NotBlank(message = "El hallazgo es obligatorio")
            @Size(max = 400, message = "El hallazgo admite hasta 400 caracteres") String finding
    ) {
    }

    public record QualityResponse(
            Long id,
            Long patientId,
            String patientName,
            String reviewerName,
            int score,
            String finding,
            LocalDateTime createdAt
    ) {
    }

    public record DashboardResponse(
            long activePatients,
            long inactivePatients,
            long doctors,
            long appointmentsToday,
            long scheduledAppointments,
            long qualityReviews,
            List<PatientResponse> recentPatients,
            List<AppointmentResponse> upcomingAppointments
    ) {
    }
}
