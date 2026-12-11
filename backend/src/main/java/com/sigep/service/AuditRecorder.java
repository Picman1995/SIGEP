package com.sigep.service;

import com.sigep.domain.AuditEvent;
import com.sigep.repo.AuditEventRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;

@Service
public class AuditRecorder {

    private static final ZoneId ZONE = ZoneId.of("America/Asuncion");

    private final AuditEventRepository events;

    public AuditRecorder(AuditEventRepository events) {
        this.events = events;
    }

    @Transactional
    public void record(String actorName, String action, String entityName, Long entityId, String detail) {
        AuditEvent event = new AuditEvent();
        event.setOccurredAt(LocalDateTime.now(ZONE));
        event.setActorName(actorName);
        event.setAction(action);
        event.setEntityName(entityName);
        event.setEntityId(entityId);
        event.setDetail(detail);
        events.save(event);
    }
}
