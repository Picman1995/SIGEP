package com.sigep.repo;

import com.sigep.domain.Patient;
import com.sigep.domain.PatientStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    List<Patient> findAllByOrderByIdDesc();
    Optional<Patient> findByDocumentNumberIgnoreCase(String documentNumber);
    boolean existsByDocumentNumberIgnoreCase(String documentNumber);
    long countByStatus(PatientStatus status);
    List<Patient> findTop5ByOrderByCreatedAtDesc();

    @Query("""
            select p from Patient p
            where lower(p.documentNumber) like lower(concat('%', :q, '%'))
               or lower(p.firstName) like lower(concat('%', :q, '%'))
               or lower(p.lastName) like lower(concat('%', :q, '%'))
            order by p.id desc
            """)
    List<Patient> search(@Param("q") String q);
}
