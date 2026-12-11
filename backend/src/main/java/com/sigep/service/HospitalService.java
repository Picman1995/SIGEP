package com.sigep.service;

import com.sigep.domain.AppUser;
import com.sigep.domain.AuditEvent;
import com.sigep.domain.Appointment;
import com.sigep.domain.AppointmentStatus;
import com.sigep.domain.Doctor;
import com.sigep.domain.Patient;
import com.sigep.domain.PatientStatus;
import com.sigep.domain.QualityReview;
import com.sigep.domain.Role;
import com.sigep.domain.Specialty;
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
import com.sigep.repo.AppointmentRepository;
import com.sigep.repo.AppUserRepository;
import com.sigep.repo.AuditEventRepository;
import com.sigep.repo.DoctorRepository;
import com.sigep.repo.PatientRepository;
import com.sigep.repo.QualityReviewRepository;
import com.sigep.repo.SpecialtyRepository;
import com.sigep.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class HospitalService {

    private static final ZoneId ZONE = ZoneId.of("America/Asuncion");
    private static final List<String> SEXES = List.of("Masculino", "Femenino", "Otro");
    private static final List<String> BLOOD = List.of("O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-");

    private final AppUserRepository users;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AppointmentRepository appointments;
    private final QualityReviewRepository reviews;
    private final SpecialtyRepository specialties;
    private final AuditEventRepository auditEvents;
    private final AuditRecorder auditRecorder;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public HospitalService(AppUserRepository users,
                           PatientRepository patients,
                           DoctorRepository doctors,
                           AppointmentRepository appointments,
                           QualityReviewRepository reviews,
                           SpecialtyRepository specialties,
                           AuditEventRepository auditEvents,
                           AuditRecorder auditRecorder,
                           PasswordEncoder encoder,
                           JwtService jwtService) {
        this.users = users;
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.reviews = reviews;
        this.specialties = specialties;
        this.auditEvents = auditEvents;
        this.auditRecorder = auditRecorder;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }

    public AuthResponse login(LoginRequest request) {
        String username = request.username().trim();
        AppUser user = users.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas"));
        if (!encoder.matches(request.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "La cuenta está desactivada");
        }
        auditRecorder.record(user.getFullName(), "INGRESO", "Usuario", user.getId(), user.getUsername());
        return auth(user);
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String username = request.username().trim().toLowerCase();
        String email = request.email().trim().toLowerCase();
        if (!username.matches("[a-z0-9._-]{3,40}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El usuario solo admite letras, números, punto, guion y guion bajo");
        }
        if (users.existsByUsernameIgnoreCase(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese usuario ya existe");
        }
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese correo ya está registrado");
        }
        AppUser user = new AppUser();
        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(request.fullName().trim());
        user.setPassword(encoder.encode(request.password()));
        user.setRole(Role.USER);
        user.setActive(true);
        AppUser saved = users.save(user);
        auditRecorder.record(saved.getFullName(), "ALTA", "Usuario", saved.getId(), saved.getFullName());
        return auth(saved);
    }

    public UserResponse me() {
        return userResponse(currentUser());
    }

    @Transactional(readOnly = true)
    public List<UserResponse> users() {
        return users.findAllByOrderByIdAsc().stream().map(this::userResponse).toList();
    }

    @Transactional
    public UserResponse updateUser(Long id, UserUpdateRequest request) {
        AppUser actor = currentUser();
        if (actor.getId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No podés modificar tu propio usuario desde aquí");
        }
        AppUser user = users.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        user.setRole(request.role());
        user.setActive(request.active());
        AppUser saved = users.save(user);
        audit("MODIFICACION", "Usuario", saved.getId(), saved.getFullName() + (saved.isActive() ? " activo" : " desactivado"));
        return userResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> patients(String query) {
        List<Patient> rows = query == null || query.isBlank()
                ? patients.findAllByOrderByIdDesc()
                : patients.search(query.trim());
        return rows.stream().map(this::patientResponse).toList();
    }

    @Transactional(readOnly = true)
    public PatientResponse patient(Long id) {
        return patientResponse(loadPatient(id));
    }

    @Transactional
    public PatientResponse createPatient(PatientRequest request) {
        if (patients.existsByDocumentNumberIgnoreCase(request.documentNumber().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un paciente con ese documento");
        }
        Patient patient = new Patient();
        applyPatient(patient, request);
        patient.setStatus(PatientStatus.ACTIVO);
        Patient saved = patients.save(patient);
        audit("ALTA", "Paciente", saved.getId(), patientLabel(saved));
        return patientResponse(saved);
    }

    @Transactional
    public PatientResponse updatePatient(Long id, PatientRequest request) {
        Patient patient = loadPatient(id);
        String document = request.documentNumber().trim();
        patients.findByDocumentNumberIgnoreCase(document)
                .filter(found -> !found.getId().equals(id))
                .ifPresent(found -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un paciente con ese documento");
                });
        applyPatient(patient, request);
        Patient saved = patients.save(patient);
        audit("MODIFICACION", "Paciente", saved.getId(), patientLabel(saved));
        return patientResponse(saved);
    }

    @Transactional
    public PatientResponse changePatientStatus(Long id, PatientStatusRequest request) {
        Patient patient = loadPatient(id);
        patient.setStatus(request.status());
        Patient saved = patients.save(patient);
        String action = saved.getStatus() == PatientStatus.INACTIVO ? "BAJA" : "ALTA";
        audit(action, "Paciente", saved.getId(), patientLabel(saved));
        return patientResponse(saved);
    }

    @Transactional
    public void deletePatient(Long id) {
        Patient patient = loadPatient(id);
        String label = patientLabel(patient);
        patients.delete(patient);
        audit("ELIMINACION", "Paciente", id, label);
    }

    @Transactional(readOnly = true)
    public List<DoctorResponse> doctors() {
        return doctors.findAllByOrderByFullNameAsc().stream().map(this::doctorResponse).toList();
    }

    @Transactional
    public DoctorResponse createDoctor(DoctorRequest request) {
        if (doctors.existsByLicenseNumberIgnoreCase(request.licenseNumber().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un médico con esa matrícula");
        }
        Doctor doctor = new Doctor();
        applyDoctor(doctor, request, true);
        Doctor saved = doctors.save(doctor);
        audit("ALTA", "Médico", saved.getId(), saved.getFullName());
        return doctorResponse(saved);
    }

    @Transactional
    public DoctorResponse updateDoctor(Long id, DoctorRequest request) {
        Doctor doctor = loadDoctor(id);
        String license = request.licenseNumber().trim();
        doctors.findByLicenseNumberIgnoreCase(license)
                .filter(found -> !found.getId().equals(id))
                .ifPresent(found -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un médico con esa matrícula");
                });
        applyDoctor(doctor, request, doctor.isActive());
        Doctor saved = doctors.save(doctor);
        audit("MODIFICACION", "Médico", saved.getId(), saved.getFullName());
        return doctorResponse(saved);
    }

    @Transactional
    public void deleteDoctor(Long id) {
        Doctor doctor = loadDoctor(id);
        if (appointments.countByDoctorId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El médico tiene citas asociadas. Cancelalas antes de eliminarlo");
        }
        String name = doctor.getFullName();
        doctors.delete(doctor);
        audit("ELIMINACION", "Médico", id, name);
    }

    @Transactional(readOnly = true)
    public List<SpecialtyResponse> specialties() {
        return specialties.findAllByOrderByNameAsc().stream().map(this::specialtyResponse).toList();
    }

    @Transactional
    public SpecialtyResponse createSpecialty(SpecialtyRequest request) {
        String name = request.name().trim();
        ensureSpecialtyName(name, null);
        Specialty specialty = new Specialty();
        specialty.setName(name);
        specialty.setActive(request.active() == null || request.active());
        Specialty saved = specialties.save(specialty);
        audit("ALTA", "Especialidad", saved.getId(), saved.getName());
        return specialtyResponse(saved);
    }

    @Transactional
    public SpecialtyResponse updateSpecialty(Long id, SpecialtyRequest request) {
        Specialty specialty = loadSpecialty(id);
        String name = request.name().trim();
        ensureSpecialtyName(name, id);
        specialty.setName(name);
        specialty.setActive(request.active() == null ? specialty.isActive() : request.active());
        Specialty saved = specialties.save(specialty);
        audit("MODIFICACION", "Especialidad", saved.getId(), saved.getName());
        return specialtyResponse(saved);
    }

    @Transactional
    public void deleteSpecialty(Long id) {
        Specialty specialty = loadSpecialty(id);
        if (doctors.countBySpecialtyId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Hay médicos con esta especialidad");
        }
        String name = specialty.getName();
        specialties.delete(specialty);
        audit("ELIMINACION", "Especialidad", id, name);
    }

    @Transactional(readOnly = true)
    public List<AuditResponse> audit() {
        return auditEvents.findAllByOrderByOccurredAtDescIdDesc().stream().map(this::auditResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> appointments() {
        return appointments.findAllByOrderByScheduledAtDesc().stream().map(this::appointmentResponse).toList();
    }

    @Transactional
    public AppointmentResponse createAppointment(AppointmentRequest request) {
        Appointment appointment = new Appointment();
        applyAppointment(appointment, request, AppointmentStatus.PROGRAMADA);
        Appointment saved = appointments.save(appointment);
        audit("ALTA", "Cita", saved.getId(), appointmentLabel(saved));
        return appointmentResponse(saved);
    }

    @Transactional
    public AppointmentResponse updateAppointment(Long id, AppointmentRequest request) {
        Appointment appointment = loadAppointment(id);
        applyAppointment(appointment, request, appointment.getStatus());
        Appointment saved = appointments.save(appointment);
        audit("MODIFICACION", "Cita", saved.getId(), appointmentLabel(saved));
        return appointmentResponse(saved);
    }

    @Transactional
    public void deleteAppointment(Long id) {
        Appointment appointment = loadAppointment(id);
        String label = appointmentLabel(appointment);
        appointments.delete(appointment);
        audit("ELIMINACION", "Cita", id, label);
    }

    @Transactional(readOnly = true)
    public List<QualityResponse> reviews() {
        return reviews.findAllByOrderByCreatedAtDesc().stream().map(this::qualityResponse).toList();
    }

    @Transactional
    public QualityResponse createReview(QualityRequest request) {
        QualityReview review = new QualityReview();
        review.setPatient(loadPatient(request.patientId()));
        review.setReviewer(currentUser());
        review.setScore(request.score());
        review.setFinding(request.finding().trim());
        QualityReview saved = reviews.save(review);
        audit("ALTA", "Calidad", saved.getId(), patientLabel(saved.getPatient()) + ", puntaje " + saved.getScore());
        return qualityResponse(saved);
    }

    @Transactional
    public void deleteReview(Long id) {
        QualityReview review = reviews.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Revisión no encontrada"));
        String label = patientLabel(review.getPatient());
        reviews.delete(review);
        audit("ELIMINACION", "Calidad", id, label);
    }

    @Transactional(readOnly = true)
    public DashboardResponse dashboard() {
        LocalDate today = LocalDate.now(ZONE);
        LocalDateTime start = today.atStartOfDay();
        LocalDateTime end = today.plusDays(1).atStartOfDay();
        return new DashboardResponse(
                patients.countByStatus(PatientStatus.ACTIVO),
                patients.countByStatus(PatientStatus.INACTIVO),
                doctors.countByActiveTrue(),
                appointments.countByScheduledAtGreaterThanEqualAndScheduledAtLessThanAndStatus(start, end, AppointmentStatus.PROGRAMADA),
                appointments.countByStatus(AppointmentStatus.PROGRAMADA),
                reviews.count(),
                patients.findTop5ByOrderByCreatedAtDesc().stream().map(this::patientResponse).toList(),
                appointments.findTop5ByStatusAndScheduledAtGreaterThanEqualOrderByScheduledAtAsc(AppointmentStatus.PROGRAMADA, LocalDateTime.now(ZONE))
                        .stream().map(this::appointmentResponse).toList()
        );
    }

    private void applyPatient(Patient patient, PatientRequest request) {
        String sex = request.sex().trim();
        if (!SEXES.contains(sex)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El sexo debe ser Masculino, Femenino u Otro");
        }
        String blood = request.bloodType() == null ? "" : request.bloodType().trim();
        if (!blood.isEmpty() && !BLOOD.contains(blood)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El grupo sanguíneo no es válido");
        }
        patient.setDocumentNumber(request.documentNumber().trim());
        patient.setFirstName(request.firstName().trim());
        patient.setLastName(request.lastName().trim());
        patient.setAge(request.age());
        patient.setSex(sex);
        patient.setPhone(request.phone().trim());
        patient.setAddress(request.address().trim());
        patient.setBloodType(blood.isEmpty() ? null : blood);
    }

    private void applyDoctor(Doctor doctor, DoctorRequest request, boolean currentActive) {
        doctor.setFullName(request.fullName().trim());
        doctor.setSpecialty(resolveSpecialty(request.specialtyId(), doctor.getSpecialty()));
        doctor.setLicenseNumber(request.licenseNumber().trim());
        doctor.setPhone(request.phone().trim());
        doctor.setActive(request.active() == null ? currentActive : request.active());
    }

    private void applyAppointment(Appointment appointment, AppointmentRequest request, AppointmentStatus fallback) {
        Patient patient = loadPatient(request.patientId());
        if (patient.getStatus() != PatientStatus.ACTIVO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El paciente está de baja y no puede recibir citas");
        }
        Doctor doctor = loadDoctor(request.doctorId());
        if (!doctor.isActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El médico no está activo");
        }
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setScheduledAt(request.scheduledAt());
        appointment.setReason(request.reason().trim());
        appointment.setStatus(request.status() == null ? fallback : request.status());
    }

    private Patient loadPatient(Long id) {
        return patients.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente no encontrado"));
    }

    private Doctor loadDoctor(Long id) {
        return doctors.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Médico no encontrado"));
    }

    private Specialty loadSpecialty(Long id) {
        return specialties.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Especialidad no encontrada"));
    }

    private Specialty resolveSpecialty(Long id, Specialty current) {
        Specialty specialty = loadSpecialty(id);
        boolean same = current != null && current.getId().equals(specialty.getId());
        if (!specialty.isActive() && !same) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La especialidad no está activa");
        }
        return specialty;
    }

    private void ensureSpecialtyName(String name, Long currentId) {
        specialties.findByNameIgnoreCase(name)
                .filter(found -> currentId == null || !found.getId().equals(currentId))
                .ifPresent(found -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe esa especialidad");
                });
    }

    private void audit(String action, String entityName, Long entityId, String detail) {
        auditRecorder.record(currentUser().getFullName(), action, entityName, entityId, detail);
    }

    private String patientLabel(Patient patient) {
        return patient.getFirstName() + " " + patient.getLastName();
    }

    private String appointmentLabel(Appointment appointment) {
        return patientLabel(appointment.getPatient()) + " con " + appointment.getDoctor().getFullName();
    }

    private Appointment loadAppointment(Long id) {
        return appointments.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cita no encontrada"));
    }

    private AppUser currentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AppUser user) {
            return user;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "No autenticado");
    }

    private AuthResponse auth(AppUser user) {
        return new AuthResponse(jwtService.generate(user), user.getUsername(), user.getFullName(), user.getRole());
    }

    private UserResponse userResponse(AppUser user) {
        return new UserResponse(user.getId(), user.getUsername(), user.getEmail(), user.getFullName(), user.getRole(), user.isActive());
    }

    private PatientResponse patientResponse(Patient patient) {
        return new PatientResponse(
                patient.getId(),
                patient.getDocumentNumber(),
                patient.getFirstName(),
                patient.getLastName(),
                patient.getAge(),
                patient.getSex(),
                patient.getPhone(),
                patient.getAddress(),
                patient.getBloodType(),
                patient.getStatus(),
                patient.getCreatedAt()
        );
    }

    private DoctorResponse doctorResponse(Doctor doctor) {
        Specialty specialty = doctor.getSpecialty();
        return new DoctorResponse(doctor.getId(), doctor.getFullName(), specialty.getId(), specialty.getName(), doctor.getLicenseNumber(), doctor.getPhone(), doctor.isActive());
    }

    private SpecialtyResponse specialtyResponse(Specialty specialty) {
        return new SpecialtyResponse(specialty.getId(), specialty.getName(), specialty.isActive());
    }

    private AuditResponse auditResponse(AuditEvent event) {
        return new AuditResponse(event.getId(), event.getOccurredAt(), event.getActorName(), event.getAction(), event.getEntityName(), event.getEntityId(), event.getDetail());
    }

    private AppointmentResponse appointmentResponse(Appointment appointment) {
        Patient patient = appointment.getPatient();
        Doctor doctor = appointment.getDoctor();
        return new AppointmentResponse(
                appointment.getId(),
                patient.getId(),
                patient.getFirstName() + " " + patient.getLastName(),
                doctor.getId(),
                doctor.getFullName(),
                doctor.getSpecialty().getName(),
                appointment.getScheduledAt(),
                appointment.getReason(),
                appointment.getStatus()
        );
    }

    private QualityResponse qualityResponse(QualityReview review) {
        Patient patient = review.getPatient();
        return new QualityResponse(
                review.getId(),
                patient.getId(),
                patient.getFirstName() + " " + patient.getLastName(),
                review.getReviewer().getFullName(),
                review.getScore(),
                review.getFinding(),
                review.getCreatedAt()
        );
    }
}
