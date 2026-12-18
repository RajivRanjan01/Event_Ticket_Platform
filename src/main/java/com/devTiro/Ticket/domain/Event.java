package com.devTiro.Ticket.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name="events")
@Getter
@Setter
public class Event {
    @Id @GeneratedValue(strategy=GenerationType.UUID)
    private UUID id;
    private UUID organiserId;
    private String name;
    private String venue;
    @Column(name="starts_at")
    private LocalDateTime start;
    private LocalDateTime endDate;
    private LocalDateTime salesStart;
    private LocalDateTime salesEnd;
    @Enumerated(EnumType.STRING)
    private EventStatusEnum status = EventStatusEnum.DRAFT;
    @OneToMany(mappedBy="event")
    private List<TicketType> ticketTypes = new ArrayList<>();
    @CreatedDate
    private LocalDateTime createdAt;
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
