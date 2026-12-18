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
@RequestMapping("/api/v1/published-events")
public class PublicEventController {
    private final TicketService service;

    @GetMapping
    public Page<EventView> browse(@RequestParam(defaultValue="") String q, Pageable page) {
        return service.browse(q, page);
    }

    @GetMapping("/{id}")
    public EventView event(@PathVariable UUID id) {
        return service.published(id);
    }
}
