package com.devTiro.Ticket.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import jakarta.validation.Valid;
import java.util.UUID;
import java.security.Principal;
import static com.devTiro.Ticket.controller.Models.*;
import static com.devTiro.Ticket.domain.EventStatusEnum.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name="Bearer")
public class BookingController {
    private final TicketService service;

    private UUID subject(Principal principal) {
        return UUID.fromString(principal.getName());
    }

    @GetMapping("/events")
    public Page<EventView> events(Principal p, Pageable page) {
        return service.mine(subject(p), page);
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    public EventView create(Principal p, @Valid @RequestBody EventInput body) {
        return service.save(subject(p), null, body);
    }

    @GetMapping("/events/{id}")
    public EventView event(Principal p, @PathVariable UUID id) {
        return service.details(subject(p), id);
    }

    @PutMapping("/events/{id}")
    public EventView update(Principal p, @PathVariable UUID id, @Valid @RequestBody EventInput body) {
        return service.save(subject(p), id, body);
    }

    @PostMapping("/events/{id}/publish")
    public EventView publish(Principal p, @PathVariable UUID id) {
        return service.transition(subject(p), id, PUBLISHED);
    }

    @PostMapping("/events/{id}/cancel")
    public EventView cancel(Principal p, @PathVariable UUID id) {
        return service.transition(subject(p), id, CANCELLED);
    }

    @PostMapping("/events/{id}/ticket-types")
    @ResponseStatus(HttpStatus.CREATED)
    public TypeView add(Principal p, @PathVariable UUID id, @Valid @RequestBody TypeInput body) {
        return service.price(subject(p), id, null, body);
    }

    @PutMapping("/events/{id}/ticket-types/{typeId}")
    public TypeView edit(Principal p, @PathVariable UUID id, @PathVariable UUID typeId,
                         @Valid @RequestBody TypeInput body) {
        return service.price(subject(p), id, typeId, body);
    }

    @GetMapping("/events/{id}/stats")
    public Stats stats(Principal p, @PathVariable UUID id) {
        return service.stats(subject(p), id);
    }

    @PostMapping("/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketView buy(Principal p, @RequestHeader("Idempotency-Key") String key,
                          @Valid @RequestBody Purchase body) {
        return service.purchase(subject(p), body.ticketTypeId(), key);
    }

    @GetMapping("/tickets")
    public Page<TicketView> purchases(Principal p, Pageable page) {
        return service.purchases(subject(p), page);
    }

    @GetMapping("/tickets/{id}")
    public TicketView ticket(Principal p, @PathVariable UUID id) {
        return service.detail(subject(p), id);
    }

    @PostMapping("/check-ins")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void admit(Principal p, @Valid @RequestBody Scan scan) {
        service.admit(subject(p), scan);
    }
}
