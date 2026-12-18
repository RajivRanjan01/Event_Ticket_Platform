package com.devTiro.Ticket.controller;

import com.devTiro.Ticket.domain.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

public class Models {
    public record EventInput(@NotBlank @Size(max=255) String name, @NotBlank @Size(max=255) String venue,
                             @NotNull @Future LocalDateTime start, @NotNull LocalDateTime endDate,
                             LocalDateTime salesStart, LocalDateTime salesEnd) {}
    public record TypeInput(@NotBlank @Size(max=255) String name,
                            @NotNull @PositiveOrZero @Digits(integer=10,fraction=2) BigDecimal price,
                            @NotNull @PositiveOrZero Integer capacity) {}
    public record Purchase(@NotNull UUID ticketTypeId) {}
    public record Scan(UUID ticketId, UUID code) {
        @AssertTrue(message="Supply exactly one ticketId or code")
        public boolean isValid() { return (ticketId == null) != (code == null); }
    }
    public record TypeView(UUID id, String name, BigDecimal price, int remaining, int capacity) {
        static TypeView of(TicketType t) {
            return new TypeView(t.getId(), t.getName(), t.getPrice(), t.getCapacity()-t.getSold(), t.getCapacity());
        }
    }
    public record EventView(UUID id, String name, String venue, LocalDateTime start, LocalDateTime endDate,
                            LocalDateTime salesStart, LocalDateTime salesEnd, EventStatusEnum status,
                            List<TypeView> ticketTypes) {
        static EventView of(Event e) {
            return new EventView(e.getId(), e.getName(), e.getVenue(), e.getStart(), e.getEndDate(),
                    e.getSalesStart(), e.getSalesEnd(), e.getStatus(),
                    e.getTicketTypes().stream().map(TypeView::of).toList());
        }
    }
    public record TicketView(UUID id, UUID eventId, UUID ticketTypeId, BigDecimal price,
                             TicketStatusEnum status, UUID code, String eventName, String venue,
                             LocalDateTime start, String typeName) {
        static TicketView of(Ticket t) {
            var type = t.getTicketType();
            var event = type.getEvent();
            var status = event.getStatus() == EventStatusEnum.CANCELLED ? TicketStatusEnum.CANCELLED : t.getStatus();
            return new TicketView(t.getId(), event.getId(), type.getId(), t.getPrice(), status, t.getValidationCode(),
                    event.getName(), event.getVenue(), event.getStart(), type.getName());
        }
    }
    public record Stats(long sold, BigDecimal gross) {}
}
