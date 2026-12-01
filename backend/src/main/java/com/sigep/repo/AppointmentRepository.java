package com.sigep.repo;

import com.sigep.domain.Appointment;
import com.sigep.domain.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findAllByOrderByScheduledAtDesc();
    long countByDoctorId(Long doctorId);
    long countByStatus(AppointmentStatus status);
    long countByScheduledAtGreaterThanEqualAndScheduledAtLessThanAndStatus(
            LocalDateTime start, LocalDateTime end, AppointmentStatus status);
    List<Appointment> findTop5ByStatusAndScheduledAtGreaterThanEqualOrderByScheduledAtAsc(
            AppointmentStatus status, LocalDateTime from);
}
