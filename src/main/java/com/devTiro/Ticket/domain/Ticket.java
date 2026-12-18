package com.devTiro.Ticket.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import java.time.LocalDateTime;
import java.util.UUID;
import java.math.BigDecimal;

@Entity
@Table(name="tickets")
@Getter
@Setter
public class Ticket {
    @Id @GeneratedValue(strategy=GenerationType.UUID)
    private UUID id;
    @ManyToOne(fetch=FetchType.LAZY)
    private TicketType ticketType;
    private UUID purchaserId;
    private String requestKey;
    private UUID validationCode = UUID.randomUUID();
    private BigDecimal price;
    private UUID checkedBy;
    private LocalDateTime checkedAt;
    @Enumerated(EnumType.STRING)
    private TicketStatusEnum status = TicketStatusEnum.PURCHASED;
    @CreatedDate
    private LocalDateTime createdAt;
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
