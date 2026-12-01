package com.sigep.service;

import com.sigep.domain.AppUser;
import com.sigep.domain.Appointment;
import com.sigep.domain.AppointmentStatus;
import com.sigep.domain.Doctor;
import com.sigep.domain.Patient;
import com.sigep.domain.PatientStatus;
import com.sigep.domain.QualityReview;
import com.sigep.domain.Role;
import com.sigep.dto.ApiDtos.AppointmentRequest;
import com.sigep.dto.ApiDtos.AppointmentResponse;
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
import com.sigep.dto.ApiDtos.UserResponse;
import com.sigep.dto.ApiDtos.UserUpdateRequest;
import com.sigep.repo.AppointmentRepository;
import com.sigep.repo.AppUserRepository;
import com.sigep.repo.DoctorRepository;
import com.sigep.repo.PatientRepository;
import com.sigep.repo.QualityReviewRepository;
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
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public HospitalService(AppUserRepository users,
                           PatientRepository patients,
                           DoctorRepository doctors,
                           AppointmentRepository appointments,
                           QualityReviewRepository reviews,
                           PasswordEncoder encoder,
                           JwtService jwtService) {
        this.users = users;
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.reviews = reviews;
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
        return auth(users.save(user));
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
        return userResponse(users.save(user));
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
        return patientResponse(patients.save(patient));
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
        return patientResponse(patients.save(patient));
    }

    @Transactional
    public PatientResponse changePatientStatus(Long id, PatientStatusRequest request) {
        Patient patient = loadPatient(id);
        patient.setStatus(request.status());
        return patientResponse(patients.save(patient));
    }

    @Transactional
    public void deletePatient(Long id) {
        if (!patients.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Paciente no encontrado");
        }
        patients.deleteById(id);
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
        return doctorResponse(doctors.save(doctor));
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
        return doctorResponse(doctors.save(doctor));
    }

    @Transactional
    public void deleteDoctor(Long id) {
        if (!doctors.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Médico no encontrado");
        }
        if (appointments.countByDoctorId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El médico tiene citas asociadas. Cancelalas antes de eliminarlo");
        }
        doctors.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> appointments() {
        return appointments.findAllByOrderByScheduledAtDesc().stream().map(this::appointmentResponse).toList();
    }

    @Transactional
    public AppointmentResponse createAppointment(AppointmentRequest request) {
        Appointment appointment = new Appointment();
        applyAppointment(appointment, request, AppointmentStatus.PROGRAMADA);
        return appointmentResponse(appointments.save(appointment));
    }

    @Transactional
    public AppointmentResponse updateAppointment(Long id, AppointmentRequest request) {
        Appointment appointment = loadAppointment(id);
        applyAppointment(appointment, request, appointment.getStatus());
        return appointmentResponse(appointments.save(appointment));
    }

    @Transactional
    public void deleteAppointment(Long id) {
        if (!appointments.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Cita no encontrada");
        }
        appointments.deleteById(id);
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
        return qualityResponse(reviews.save(review));
    }

    @Transactional
    public void deleteReview(Long id) {
        if (!reviews.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Revisión no encontrada");
        }
        reviews.deleteById(id);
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
        doctor.setSpecialty(request.specialty().trim());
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
        return new DoctorResponse(doctor.getId(), doctor.getFullName(), doctor.getSpecialty(), doctor.getLicenseNumber(), doctor.getPhone(), doctor.isActive());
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
                doctor.getSpecialty(),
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
