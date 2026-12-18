package com.devTiro.Ticket.controller;

import com.devTiro.Ticket.domain.*;
import com.devTiro.Ticket.repositories.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import static com.devTiro.Ticket.controller.Models.*;
import static com.devTiro.Ticket.domain.EventStatusEnum.*;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
@RequiredArgsConstructor
public class TicketService {
    private final EventRepository events;
    private final TypeRepository types;
    private final TicketRepository tickets;

    private static ResponseStatusException missing() {
        return new ResponseStatusException(NOT_FOUND, "Resource not found");
    }

    // Take this lock before reading mutable inventory or admission state.
    private Event locked(UUID id) {
        return events.lock(id).orElseThrow(TicketService::missing);
    }

    Event owned(UUID id, UUID owner) {
        Event e = locked(id);
        if (!owner.equals(e.getOrganiserId())) throw new ResponseStatusException(FORBIDDEN, "Not your event");
        return e;
    }

    public Page<EventView> browse(String q, Pageable page) {
        return events.findByStatusAndNameContainingIgnoreCase(PUBLISHED, q, page).map(EventView::of);
    }

    public EventView published(UUID id) {
        return events.findById(id).filter(e -> e.getStatus()==PUBLISHED)
                .map(EventView::of).orElseThrow(TicketService::missing);
    }

    public Page<EventView> mine(UUID owner, Pageable page) {
        return events.findByOrganiserId(owner, page).map(EventView::of);
    }

    public EventView details(UUID owner, UUID id) {
        return EventView.of(owned(id, owner));
    }

    public EventView save(UUID owner, UUID id, EventInput input) {
        Event e = id == null ? new Event() : owned(id, owner);
        if (e.getStatus()==CANCELLED) throw new ResponseStatusException(CONFLICT, "Event cancelled");
        var deadline = input.salesEnd()==null ? input.start() : input.salesEnd();
        if (!input.start().isBefore(input.endDate()) || deadline.isAfter(input.start())
                || (input.salesStart()!=null && !input.salesStart().isBefore(deadline)))
            throw new ResponseStatusException(BAD_REQUEST, "Invalid event or sale dates");
        e.setOrganiserId(owner);
        e.setName(input.name());
        e.setVenue(input.venue());
        e.setStart(input.start());
        e.setEndDate(input.endDate());
        e.setSalesStart(input.salesStart());
        e.setSalesEnd(input.salesEnd());
        return EventView.of(events.save(e));
    }

    public EventView transition(UUID owner, UUID id, EventStatusEnum status) {
        Event e = owned(id, owner);
        if (e.getStatus()==CANCELLED || (status==PUBLISHED && e.getStatus()!=DRAFT))
            throw new ResponseStatusException(CONFLICT, "Invalid event transition");
        e.setStatus(status);
        return EventView.of(e);
    }

    public TypeView price(UUID owner, UUID eventId, UUID typeId, TypeInput input) {
        Event e = owned(eventId, owner);
        if (e.getStatus()==CANCELLED) throw new ResponseStatusException(CONFLICT, "Event cancelled");
        TicketType t = typeId == null ? new TicketType() : types.findById(typeId)
                .filter(type -> eventId.equals(type.getEvent().getId())).orElseThrow(TicketService::missing);
        if (input.capacity()<t.getSold()) throw new ResponseStatusException(CONFLICT, "Below sold count");
        t.setEvent(e);
        t.setName(input.name());
        t.setPrice(input.price());
        t.setCapacity(input.capacity());
        return TypeView.of(types.save(t));
    }

    public Stats stats(UUID owner, UUID id) {
        var e = owned(id, owner);
        return new Stats(e.getTicketTypes().stream().mapToLong(TicketType::getSold).sum(),
                Objects.requireNonNullElse(tickets.gross(id), BigDecimal.ZERO));
    }

    public Page<TicketView> purchases(UUID buyer, Pageable page) {
        return tickets.findByPurchaserId(buyer, page).map(TicketView::of);
    }

    public TicketView detail(UUID buyer, UUID id) {
        return tickets.findByIdAndPurchaserId(id, buyer).map(TicketView::of).orElseThrow(TicketService::missing);
    }

    public TicketView purchase(UUID buyer, UUID typeId, String key) {
        if (!key.matches("[!-~]{1,128}")) throw new ResponseStatusException(BAD_REQUEST, "Invalid Idempotency-Key");
        Event e = locked(types.eventFor(typeId).orElseThrow(TicketService::missing));
        var existing = tickets.findByPurchaserIdAndRequestKey(buyer, key);
        if (existing.isPresent()) {
            TicketView previous = TicketView.of(existing.get());
            if (!previous.ticketTypeId().equals(typeId))
                throw new ResponseStatusException(CONFLICT, "Key already used for another ticket type");
            return previous;
        }
        var now = LocalDateTime.now(java.time.ZoneOffset.UTC);
        if (e.getStatus()!=PUBLISHED || !now.isBefore(e.getStart())
                || (e.getSalesStart()!=null && now.isBefore(e.getSalesStart()))
                || (e.getSalesEnd()!=null && !now.isBefore(e.getSalesEnd())))
            throw new ResponseStatusException(CONFLICT, "Sales closed");
        TicketType type = types.findById(typeId).orElseThrow(TicketService::missing);
        if (type.getSold() >= type.getCapacity()) throw new ResponseStatusException(CONFLICT, "Sold out");
        type.setSold(type.getSold()+1);
        Ticket ticket = new Ticket();
        ticket.setTicketType(type);
        ticket.setPrice(type.getPrice());
        ticket.setPurchaserId(buyer);
        ticket.setRequestKey(key);
        return TicketView.of(tickets.save(ticket));
    }

    public void admit(UUID staff, Scan scan) {
        Event e = locked(tickets.eventFor(scan.ticketId(), scan.code()).orElseThrow(TicketService::missing));
        Ticket t = (scan.code()==null ? tickets.findById(scan.ticketId()) : tickets.findByValidationCode(scan.code()))
                .orElseThrow(TicketService::missing);
        if (e.getStatus()!=PUBLISHED || t.getStatus()!=TicketStatusEnum.PURCHASED)
            throw new ResponseStatusException(CONFLICT, "Ticket already used or inactive");
        t.setStatus(TicketStatusEnum.USED);
        t.setCheckedAt(LocalDateTime.now(java.time.ZoneOffset.UTC));
        t.setCheckedBy(staff);
    }
}
