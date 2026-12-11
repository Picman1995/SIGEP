package com.sigep.repo;

import com.sigep.domain.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    List<Doctor> findAllByOrderByFullNameAsc();
    Optional<Doctor> findByLicenseNumberIgnoreCase(String licenseNumber);
    boolean existsByLicenseNumberIgnoreCase(String licenseNumber);
    long countByActiveTrue();
    long countBySpecialtyId(Long specialtyId);
}
