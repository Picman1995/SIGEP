package com.sigep.web;

import com.sigep.dto.ApiDtos.AppointmentRequest;
import com.sigep.dto.ApiDtos.AppointmentResponse;
import com.sigep.dto.ApiDtos.AuditResponse;
import com.sigep.dto.ApiDtos.AuthResponse;
import com.sigep.dto.ApiDtos.DashboardResponse;
import com.sigep.dto.ApiDtos.DoctorRequest;
import com.sigep.dto.ApiDtos.DoctorResponse;
import com.sigep.dto.ApiDtos.LoginRequest;
import com.sigep.dto.ApiDtos.PatientRequest;
import com.sigep.dto.ApiDtos.PatientResponse;
import com.sigep.dto.ApiDtos.PatientStatusRequest;
import com.sigep.dto.ApiDtos.QualityRequest;
import com.sigep.dto.ApiDtos.QualityResponse;
import com.sigep.dto.ApiDtos.RegisterRequest;
import com.sigep.dto.ApiDtos.SpecialtyRequest;
import com.sigep.dto.ApiDtos.SpecialtyResponse;
import com.sigep.dto.ApiDtos.UserResponse;
import com.sigep.dto.ApiDtos.UserUpdateRequest;
import com.sigep.service.HospitalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class SigepController {

    private final HospitalService hospital;

    public SigepController(HospitalService hospital) {
        this.hospital = hospital;
    }

    @PostMapping("/auth/login")
    AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return hospital.login(request);
    }

    @PostMapping("/auth/register")
    ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hospital.register(request));
    }

    @GetMapping("/auth/me")
    UserResponse me() {
        return hospital.me();
    }

    @GetMapping("/dashboard")
    DashboardResponse dashboard() {
        return hospital.dashboard();
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    List<UserResponse> users() {
        return hospital.users();
    }

    @PatchMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    UserResponse updateUser(@PathVariable Long id, @Valid @RequestBody UserUpdateRequest request) {
        return hospital.updateUser(id, request);
    }

    @GetMapping("/patients")
    List<PatientResponse> patients(@RequestParam(required = false) String q) {
        return hospital.patients(q);
    }

    @GetMapping("/patients/{id}")
    PatientResponse patient(@PathVariable Long id) {
        return hospital.patient(id);
    }

    @PostMapping("/patients")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    ResponseEntity<PatientResponse> createPatient(@Valid @RequestBody PatientRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hospital.createPatient(request));
    }

    @PutMapping("/patients/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    PatientResponse updatePatient(@PathVariable Long id, @Valid @RequestBody PatientRequest request) {
        return hospital.updatePatient(id, request);
    }

    @PatchMapping("/patients/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    PatientResponse changePatientStatus(@PathVariable Long id, @Valid @RequestBody PatientStatusRequest request) {
        return hospital.changePatientStatus(id, request);
    }

    @DeleteMapping("/patients/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ResponseEntity<Void> deletePatient(@PathVariable Long id) {
        hospital.deletePatient(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/doctors")
    List<DoctorResponse> doctors() {
        return hospital.doctors();
    }

    @PostMapping("/doctors")
    @PreAuthorize("hasRole('ADMIN')")
    ResponseEntity<DoctorResponse> createDoctor(@Valid @RequestBody DoctorRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hospital.createDoctor(request));
    }

    @PutMapping("/doctors/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    DoctorResponse updateDoctor(@PathVariable Long id, @Valid @RequestBody DoctorRequest request) {
        return hospital.updateDoctor(id, request);
    }

    @DeleteMapping("/doctors/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ResponseEntity<Void> deleteDoctor(@PathVariable Long id) {
        hospital.deleteDoctor(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/specialties")
    @PreAuthorize("hasRole('ADMIN')")
    List<SpecialtyResponse> specialties() {
        return hospital.specialties();
    }

    @PostMapping("/specialties")
    @PreAuthorize("hasRole('ADMIN')")
    ResponseEntity<SpecialtyResponse> createSpecialty(@Valid @RequestBody SpecialtyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hospital.createSpecialty(request));
    }

    @PutMapping("/specialties/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    SpecialtyResponse updateSpecialty(@PathVariable Long id, @Valid @RequestBody SpecialtyRequest request) {
        return hospital.updateSpecialty(id, request);
    }

    @DeleteMapping("/specialties/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ResponseEntity<Void> deleteSpecialty(@PathVariable Long id) {
        hospital.deleteSpecialty(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/audit")
    @PreAuthorize("hasRole('ADMIN')")
    List<AuditResponse> audit() {
        return hospital.audit();
    }

    @GetMapping("/appointments")
    List<AppointmentResponse> appointments() {
        return hospital.appointments();
    }

    @PostMapping("/appointments")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    ResponseEntity<AppointmentResponse> createAppointment(@Valid @RequestBody AppointmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hospital.createAppointment(request));
    }

    @PutMapping("/appointments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    AppointmentResponse updateAppointment(@PathVariable Long id, @Valid @RequestBody AppointmentRequest request) {
        return hospital.updateAppointment(id, request);
    }

    @DeleteMapping("/appointments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    ResponseEntity<Void> deleteAppointment(@PathVariable Long id) {
        hospital.deleteAppointment(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/quality-reviews")
    @PreAuthorize("hasAnyRole('ADMIN','QUALITY')")
    List<QualityResponse> reviews() {
        return hospital.reviews();
    }

    @PostMapping("/quality-reviews")
    @PreAuthorize("hasAnyRole('ADMIN','QUALITY')")
    ResponseEntity<QualityResponse> createReview(@Valid @RequestBody QualityRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hospital.createReview(request));
    }

    @DeleteMapping("/quality-reviews/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ResponseEntity<Void> deleteReview(@PathVariable Long id) {
        hospital.deleteReview(id);
        return ResponseEntity.noContent().build();
    }
}
